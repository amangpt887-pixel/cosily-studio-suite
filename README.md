# Cosily Studio Suite

Use this full prompt in Lovable:

Build a Flutter app for a boutique owner called Cosily Designer Studio that runs on Android mobile and Windows desktop. The app must be responsive, clean, professional, offline-first, and easy to use on both phone and desktop.

Main Goal

Create one app to manage:

client details

measurements

orders

bill generation

printing

PDF export

WhatsApp sharing

payment tracking

designer department orders

Platforms

Android mobile

Windows desktop

Responsive layout for small and large screens

Support touch, mouse, and keyboard

Core Features

Save client name, phone number, WhatsApp number, address, city, state, country, ZIP code

Save full measurement details

Create orders

Add item photo or design picture

Generate bills automatically

Print bills and measurement sheets

Export as PDF

Share on WhatsApp or other apps

Search old clients quickly

Track orders and delivery status

Store boutique logo and shop details

Screens

Splash screen

Dashboard

Add Client screen

Measurement form screen

Customer profile screen

New Order screen

Bill generation screen

Bill preview screen

Orders list screen

Payment history screen

Search client screen

Reports screen

Settings screen for logo, shop name, phone, address

Client Form Fields

Client Name

Phone Number

WhatsApp Number

Address

City

State

Country

ZIP / PIN Code

Notes

Measurement Form Fields

Put client name and phone number at the top, then add:

Length

Shoulder

Chest

Kamar / Waist

Hip

Gaira / Flare

Neck Width

Neck Deep

Sleeve Length

Cuff

Arm Hole

Trouser Length

Pancha / Bottom

Thigh

Belt

Asan Front

Asan Back

Notes

Order Form Fields

Order Number

Order Date

Delivery Date

Client Name

Phone Number

Item Name

Color

Quantity

Design / Picture

Department / Order Type

Notes

Order Status: pending, ready, delivered

Department Options

Add a field called Department / Order Type with these values:

Designer Department

Stitching Department

Alteration Department

Billing / Sales

Designer Department Rule

If Department = Designer Department, then:

show:

Order Number

Client Name

Phone Number

Item Name

Color

Quantity

Design / Picture

Delivery Date

Notes

hide payment fields:

Price

Advance Paid

Balance

Payment Plan

If Department = Billing / Sales, then show payment fields:

Price

Advance Paid

Balance

Bill Features

Full-screen bill layout

Boutique logo at the top

Shop name and contact details

Client details

Measurement details

Order details

Item photo or design picture

Total amount

Advance paid

Remaining balance

Bill number and date

Thank-you message at the bottom

Export bill as PDF

Print bill

Share bill

Print Options

Include:

Print Bill

Print Measurement Sheet

Save as PDF before printing

Share PDF after printing

UI Style

Modern boutique-style design

Clean and elegant layout

White background with soft accent colors

Rounded cards

Large readable fonts

Simple input fields

Fixed action buttons at the bottom

Professional invoice look

Data Storage

Use SQLite for offline storage

Save clients, measurements, orders, payments, and bills locally

Reuse saved client data for repeat orders

Auto-fill previous customer details

Dashboard Actions

Add Client

New Measurement

New Order

Generate Bill

Search Client

Print Bill

View Pending Payments

View Recent Orders

View Designer Orders

Extra Features

Upload boutique logo from gallery

Upload design photo for order

Edit shop name and contact details

Auto-generate bill number

View previous orders for a client

Daily sales summary

Simple filters for pending and delivered orders

Low payment reminder

Department-based order filtering

Behavior

Open directly to the dashboard

Keep forms simple and fast

Reduce typing by reusing saved data

Make bill generation and printing one tap

Work without internet

Look good on both mobile and Windows desktop

Tech Requirements

Flutter

Material 3 UI

SQLite local database

PDF generation package

Print package

Share package

Clean modular structure with models, screens, widgets, services, and database folders

If you want, I can also make:

a shorter Lovable prompt

a prompt only for the order form

a prompt only for the bill screen with logo and print

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://cosily-studio-suite.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/886d9d65-8858-47fd-bf11-df588678d13a).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
