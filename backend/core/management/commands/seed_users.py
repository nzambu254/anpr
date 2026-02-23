"""
Management command: python manage.py seed_users

Creates the three default test users described in the setup guide.
"""

from django.core.management.base import BaseCommand
from core.models import User


class Command(BaseCommand):
    help = "Seed the database with default test users (admin, security, tenant)."

    def handle(self, *args, **options):
        users = [
            {
                "username": "admin",
                "email": "admin@estate.com",
                "password": "admin123",
                "role": User.Role.ADMIN,
                "is_staff": True,
                "is_superuser": True,
            },
            {
                "username": "security1",
                "email": "security1@estate.com",
                "password": "security123",
                "role": User.Role.SECURITY,
            },
            {
                "username": "tenant1",
                "email": "tenant1@estate.com",
                "password": "tenant123",
                "role": User.Role.TENANT,
                "house_number": "A12",
            },
        ]

        for data in users:
            password = data.pop("password")
            username = data["username"]
            user, created = User.objects.get_or_create(
                username=username, defaults=data
            )
            if created:
                user.set_password(password)
                user.save()
                self.stdout.write(self.style.SUCCESS(f"Created user: {username}"))
            else:
                self.stdout.write(self.style.WARNING(f"User already exists: {username}"))
