
from django.core.management.base import BaseCommand
from django.db import transaction

import cloudinary
import cloudinary.api
import cloudinary.uploader

from tickets.models import TicketAttachment
from tickets.views import configure_cloudinary


class Command(BaseCommand):
    help = (
        "Migrate legacy public Cloudinary ticket attachments "
        "to authenticated delivery."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--apply",
            action="store_true",
            help="Actually migrate assets. Without this flag, only preview.",
        )

    def handle(self, *args, **options):
        apply_changes = options["apply"]

        configure_cloudinary()

        attachments = TicketAttachment.objects.filter(
            cloudinary_public_id__isnull=True,
        ).exclude(file="")

        if not attachments.exists():
            self.stdout.write(
                self.style.SUCCESS("No legacy attachments found.")
            )
            return

        self.stdout.write(
            f"Found {attachments.count()} legacy attachment(s)."
        )

        if not apply_changes:
            self.stdout.write(
                self.style.WARNING(
                    "DRY RUN: No Cloudinary or database changes will be made."
                )
            )

        for attachment in attachments.iterator():
            self.process_attachment(attachment, apply_changes)

    def process_attachment(self, attachment, apply_changes):

        public_id = attachment.file.name

        self.stdout.write(
            f"\nAttachment #{attachment.pk}: {public_id}"
        )

        try:
            asset = self.find_asset(public_id)

            if asset is None:
                raise RuntimeError(
                    "Asset not found in upload or authenticated delivery."
                )

            if asset["type"] == "upload":

                self.stdout.write(
                    "Current delivery: PUBLIC (upload)"
                )

                if not apply_changes:
                    self.stdout.write(
                        "Would convert this asset to authenticated."
                    )
                    return

                cloudinary.uploader.rename(
                    public_id,
                    public_id,
                    resource_type=asset["resource_type"],
                    type="upload",
                    to_type="authenticated",
                    invalidate=True,
                )

                asset = cloudinary.api.resource(
                    public_id,
                    resource_type=asset["resource_type"],
                    type="authenticated",
                )

            elif asset["type"] == "authenticated":

                self.stdout.write(
                    "Asset is already authenticated."
                )

            else:
                raise RuntimeError(
                    f"Unsupported delivery type: {asset['type']}"
                )

            if asset["type"] != "authenticated":
                raise RuntimeError(
                    "Cloudinary did not confirm authenticated delivery."
                )

            if not apply_changes:
                return

            with transaction.atomic():
                updated = TicketAttachment.objects.filter(
                    pk=attachment.pk,
                    cloudinary_public_id__isnull=True,
                ).update(
                    cloudinary_public_id=asset["public_id"],
                    cloudinary_asset_id=asset.get("asset_id"),
                    cloudinary_resource_type=asset["resource_type"],
                    cloudinary_delivery_type=asset["type"],
                    cloudinary_format=asset.get("format"),
                )

            if updated != 1:
                raise RuntimeError(
                    "Database record was not updated. "
                    "Re-run the command to reconcile metadata."
                )

            self.stdout.write(
                self.style.SUCCESS(
                    "Successfully secured and synchronized."
                )
            )

        except Exception as exc:
            self.stderr.write(
                self.style.ERROR(
                    f"FAILED attachment #{attachment.pk}: {exc}"
                )
            )

    def find_asset(self, public_id):

        for delivery_type in ("authenticated", "upload"):
            try:
                return cloudinary.api.resource(
                    public_id,
                    resource_type="image",
                    type=delivery_type,
                )
            except cloudinary.exceptions.NotFound:
                continue

        return None
