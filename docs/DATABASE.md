# Bonjour Beirut - Database Documentation

## Technologies
- Laravel
- PHP
- MySQL / MariaDB (XAMPP)
- Eloquent ORM
- Git and GitHub

## Database Name
bonjour_beirut_db

## Business Tables

1. users: Customer and administrator accounts.
2. rooms: Room details, prices and capacity.
3. bookings: Hotel reservations.
4. payments: Payment records.
5. verification_codes: Email and booking verification.

## Relationships

- User has many bookings.
- Room has many bookings.
- Booking belongs to a user and a room.
- Booking has at most one payment.
- User has many verification codes.
- Booking can have many verification codes.
- Admin can record multiple payments.

## Database Constraints

- Unique email addresses.
- Unique room numbers.
- Unique booking references.
- One payment per booking.
- Positive prices and payment amounts.
- Positive room capacity and size.
- Checkout date must be after check-in.
- Foreign key constraints.

## Installation

Configure the local MySQL database in .env.

Run:

php artisan config:clear
php artisan migrate
php artisan db:seed --class=RoomSeeder

## Models

- User.php
- Room.php
- Booking.php
- Payment.php
- VerificationCode.php

## Initial Room Data

| Room | Type | Price | Guests | Size |
|---|---|---:|---:|---:|
| 101 | Classic | 85 USD | 2 | 28 m2 |
| 102 | Deluxe | 120 USD | 2 | 38 m2 |
| 201 | Family | 180 USD | 4 | 56 m2 |
| 301 | Suite | 250 USD | 3 | 70 m2 |

## Authentication

Standard email and password authentication.
Google login is not included.

## Testing

- Clean migration installation.
- Room seeder execution.
- Eloquent model accessibility.
- Database rebuilding.

## Security

Never commit .env or database credentials.
Passwords must be hashed.
Verification codes must not be stored in plaintext.