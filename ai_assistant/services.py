
import json

from django.conf import settings
from groq import Groq


def classify_ticket(title, description):
    if not settings.GROQ_API_KEY:
        raise ValueError("Groq API key is not configured.")

    client = Groq(api_key=settings.GROQ_API_KEY)

    response = client.chat.completions.create(
        model="openai/gpt-oss-120b",
        messages=[
            {
                "role": "system",
                "content": """
                You are an AI support ticket classifier.

                Classify tickets into one category:
                technical, billing, account, general.

                Select priority:
                low, medium, high, urgent.

                Return only valid JSON in this format:
                {
                    "category": "technical",
                    "priority": "high",
                    "reason": "Brief explanation"
                }

                Do not invent information.
                """
            },
            {
                "role": "user",
                "content": f"""
                Ticket title: {title}

                Ticket description: {description}
                """
            }
        ],
        temperature=0.2,
        response_format={"type": "json_object"},
        max_tokens=300,
    )

    return json.loads(response.choices[0].message.content)


def generate_ticket_response(title, description, status, priority):
    if not settings.GROQ_API_KEY:
        raise ValueError("Groq API key is not configured.")

    client = Groq(api_key=settings.GROQ_API_KEY)

    response = client.chat.completions.create(
        model="openai/gpt-oss-120b",
        messages=[
            {
                "role": "system",
                "content": """
                You are a professional customer support assistant.

                Generate a helpful, polite and professional reply
                to the customer based on the support ticket.

                Rules:
                - Address the customer's issue directly.
                - Use simple and clear English.
                - Do not invent solutions or claim actions were completed.
                - If information is insufficient, ask the customer
                  for the necessary details.
                - Do not mention internal ticket classifications.
                - Return only valid JSON in this format:

                {
                    "suggested_reply": "Your response here"
                }
                """
            },
            {
                "role": "user",
                "content": f"""
                Ticket title: {title}
                Ticket description: {description}
                Ticket status: {status}
                Ticket priority: {priority}
                """
            }
        ],
        temperature=0.3,
        response_format={"type": "json_object"},
        max_tokens=500,
    )

    return json.loads(response.choices[0].message.content)
