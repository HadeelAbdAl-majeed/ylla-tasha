# Ylla-Tasha | يلّا طشّة

### Places • People • Experiences

**Discover Jordan. Connect with People. Create Experiences.**

Ylla-Tasha is a tourism, local experiences, and social discovery platform designed to help people explore Jordan, discover destinations, book services, participate in activities, and connect with others through shared experiences.

The platform combines tourism discovery, an online marketplace, community-based trips, and planned AI-powered travel assistance within a unified digital ecosystem.

---

## Application Screenshots

### Admin Login

![Ylla-Tasha Admin Login](docs/screenshots/admin-login.png)

### Admin Dashboard

![Ylla-Tasha Admin Dashboard](docs/screenshots/dashboard.png)

---

## 1. Project Overview

Ylla-Tasha aims to simplify the process of discovering places, planning trips, and accessing tourism-related services across Jordan.

The platform is designed to connect customers, local businesses, experience providers, and communities while supporting local tourism and economic development.

### Project Objectives

- Promote local tourism across Jordan.
- Support local businesses and experience providers.
- Simplify service discovery and reservations.
- Encourage social interaction through shared trips.
- Provide personalized travel planning through future AI integration.
- Establish a centralized administrative management system.
- Build a scalable and maintainable full-stack application.

---

## 2. Platform Categories

The platform organizes experiences into four main categories:

### Stay & Dine

- Hotels
- Resorts
- Camps
- Guesthouses
- Restaurants
- Cafés

### Out & About

- Hiking
- Adventure activities
- Nature and parks
- Water activities
- Entertainment
- Historical sites

### Celebrate Jordan

- Festivals
- Concerts
- Cultural events
- Exhibitions
- Seasonal events

### Local Experiences

- Cooking experiences
- Handicrafts
- Farm experiences
- Guided tours
- Bedouin experiences

---

## 3. User Roles

| Role | Responsibilities |
|---|---|
| Guest | Discover places, services, and experiences |
| Customer | Manage reservations, favorites, reviews, and social trips |
| Business Owner | Manage businesses, services, availability, and reservations |
| Administrator | Manage platform entities, users, verification requests, and administrative operations |

Business ownership is designed as an additional account capability granted through an administrative verification process rather than a separate user identity.

The current implementation focuses on the administrative dashboard. Customer-facing and business-owner interfaces are planned for subsequent development phases.

---

## 4. Current Implementation

### Admin Authentication and Authorization

- Administrator login and logout.
- Session-based authentication.
- Laravel Sanctum authentication for administrative APIs.
- Custom Admin Middleware.
- Role-based access control.
- Account status validation.
- Login rate limiting.
- CSRF protection.
- Remember Me functionality.
- Password visibility toggle.
- Responsive login interface.
- Protected administrative routes.

### Admin Dashboard

- Total users.
- Total businesses.
- Total services.
- Total bookings.
- Booking activity charts.
- Booking status distribution.
- Recent booking records.
- Dynamic statistics retrieved through REST APIs.

### Users Management

- View registered users.
- Create customer accounts.
- Update user information.
- Delete eligible user accounts.
- Search and filter users.
- Manage account status.
- View business ownership status.
- Pagination.
- Administrative account protection.

### Categories Management

- Create categories.
- Create subcategories.
- Update category information.
- Delete eligible categories.
- Manage category activation.
- Parent-child relationships.
- Search, filtering, and pagination.

### Locations Management

- Manage countries, governorates, cities, districts, and areas.
- Create and update locations.
- Delete eligible locations.
- Hierarchical location relationships.
- Geographic coordinates.
- Parent relationship validation.
- Circular relationship prevention.
- Search, filtering, and pagination.

### Businesses Management

- Create business records.
- View and update business information.
- Delete eligible businesses.
- Assign eligible business owners.
- Manage business categories and locations.
- Manage commercial businesses and public places.
- Manage business status.
- Display verification status.
- Search, filtering, and pagination.

### Services Management

- Create, view, update, and delete eligible services.
- Associate services with businesses and categories.
- Manage service pricing.
- Manage payment types.
- Configure service duration and capacity.
- Manage booking availability flags.
- Manage service status.
- Validate pricing and deposit requirements.
- Search, filtering, and pagination.

### Verification Management

- View owner and business verification requests.
- Review applicant information.
- View verification documents.
- Download authorized verification documents.
- Approve verification requests.
- Reject verification requests with a rejection reason.
- Update associated verification statuses.
- Store reviewer information and review timestamps.
- Search, filtering, and pagination.

Verification documents are stored privately and accessed through protected administrative endpoints.

Verification workflows require final end-to-end testing before production deployment.

### Bookings Management

- View booking records.
- View detailed booking information.
- Display customer, business, and service information.
- Display scheduled dates and booking quantities.
- Display pricing and payment types.
- Monitor booking statuses.
- Filter bookings by status, payment type, and date.
- Search and pagination.

The current administrative booking module provides monitoring and inspection functionality. Customer booking creation, payment processing, and the complete booking lifecycle are planned for future phases.

---

## 5. Technology Stack

| Layer | Technologies |
|---|---|
| Backend | Laravel 12, PHP 8+ |
| Frontend | Blade, HTML5, CSS3, JavaScript |
| UI Framework | Bootstrap |
| Database | MySQL |
| ORM | Laravel Eloquent |
| API | RESTful API |
| Authentication | Laravel Authentication, Laravel Sanctum |
| HTTP Client | Axios |
| Data Visualization | Chart.js |
| Icons | Lucide Icons |
| Notifications and Dialogs | SweetAlert2 |
| Asset Bundling | Vite |
| Dependency Management | Composer, npm |
| Version Control | Git, GitHub |
| Development Tools | VS Code, Postman, Laravel Artisan |

---

## 6. System Architecture

Ylla-Tasha follows a modular monolithic architecture using Laravel's Model-View-Controller (MVC) pattern.

The administrative interface communicates with RESTful API endpoints using Axios, separating data management from frontend presentation.

### Application Flow

```text
Administrator
      |
      v
Blade / HTML / CSS / JavaScript
      |
      v
Axios HTTP Requests
      |
      v
Laravel REST API Routes
      |
      v
Authentication & Admin Middleware
      |
      v
Controllers & Validation
      |
      v
Eloquent Models & Relationships
      |
      v
MySQL Database
```

### Architectural Principles

- Separation of concerns.
- MVC architecture.
- RESTful API design.
- Reusable frontend components and styles.
- Relational database design.
- Server-side validation.
- Authentication and authorization.
- Consistent error handling.
- Maintainable and extensible code.

---

## 7. Database Design

The database contains 25 core business-domain tables, in addition to Laravel infrastructure tables.

| Table | Purpose |
|---|---|
| users | User accounts and account capabilities |
| categories | Categories and subcategories |
| locations | Hierarchical geographic locations |
| businesses | Commercial businesses and public places |
| services | Business services and experiences |
| availability_slots | Service availability and capacity |
| bookings | Customer reservation records |
| verification_requests | Owner and business verification requests |
| verification_documents | Supporting verification documents |
| subscription_plans | Business subscription plans |
| subscriptions | Business subscription records |
| offers | Promotional offers and discounts |
| advertisements | Sponsored content and advertisements |
| payments | Payment transaction records |
| refunds | Payment refund records |
| wallet_transactions | Business wallet transaction records |
| withdrawals | Business withdrawal requests |
| trips | Community and social trips |
| trip_participants | Trip participation requests |
| reviews | Customer reviews and ratings |
| reports | Platform moderation reports |
| media | Images and videos |
| favorites | Saved businesses, services, and trips |
| ai_plans | AI-generated travel plan records |
| ai_plan_items | Individual travel plan recommendations |

The database schema includes support for future modules that are not yet fully implemented.

### Database Features

- Primary and foreign keys.
- One-to-One relationships where applicable.
- One-to-Many relationships.
- Many-to-Many relationships.
- Polymorphic relationships.
- Unique constraints.
- Nullable relationships.
- Referential integrity.
- Soft deletes for selected entities.
- JSON attributes.
- Database migrations and seeders.

---

## 8. REST API Documentation

### Base URL

```text
http://127.0.0.1:8000/api/admin
```

Administrative endpoints require authentication and administrator authorization.

### Dashboard

| Method | Endpoint | Description |
|---|---|---|
| GET | /dashboard | Retrieve dashboard statistics |
| GET | /me | Retrieve authenticated administrator information |

### Resource Management

The following resources support standard RESTful CRUD operations:

- /users
- /categories
- /locations
- /businesses
- /services

| Method | Endpoint | Description |
|---|---|---|
| GET | /resource | Retrieve resource records |
| POST | /resource | Create a resource |
| GET | /resource/{id} | Retrieve a specific resource |
| PUT/PATCH | /resource/{id} | Update a resource |
| DELETE | /resource/{id} | Delete an eligible resource |

### Verification Requests

| Method | Endpoint |
|---|---|
| GET | /verifications |
| GET | /verifications/{verification} |
| PATCH | /verifications/{verification}/approve |
| PATCH | /verifications/{verification}/reject |
| GET | /verifications/{verification}/documents/{document} |

### Bookings

| Method | Endpoint | Description |
|---|---|---|
| GET | /bookings | Retrieve booking records |
| GET | /bookings/{booking} | Retrieve booking details |

### HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 401 | Unauthenticated |
| 403 | Forbidden |
| 404 | Resource not found |
| 409 | Resource conflict |
| 419 | CSRF token mismatch or expired session |
| 422 | Validation error |
| 429 | Too many requests |
| 500 | Internal server error |

The administrative frontend uses Axios to communicate with the API using Laravel Sanctum's stateful session authentication.

---

## 9. Project Structure

```text
ylla-tasha/
|
|-- app/
|   |-- Http/
|   |   |-- Controllers/
|   |   |   |-- Admin/
|   |   |   |-- Api/
|   |   |       |-- Admin/
|   |   |-- Middleware/
|   |-- Models/
|   |-- Providers/
|
|-- bootstrap/
|   |-- app.php
|
|-- config/
|
|-- database/
|   |-- migrations/
|   |-- seeders/
|   |-- factories/
|
|-- public/
|   |-- images/
|   |   |-- admin/
|   |   |-- auth/
|   |   |-- brand/
|
|-- resources/
|   |-- css/
|   |   |-- admin/
|   |   |-- app.css
|   |-- js/
|   |   |-- admin/
|   |   |-- app.js
|   |-- views/
|       |-- admin/
|       |-- layouts/
|
|-- routes/
|   |-- web.php
|   |-- api.php
|
|-- storage/
|-- tests/
|-- .env.example
|-- composer.json
|-- package.json
|-- README.md
```

---

## 10. Installation and Setup

### Prerequisites

- PHP 8.2 or higher, subject to Composer dependency requirements.
- Composer.
- MySQL.
- Node.js and npm compatible with the installed Vite version.
- Git.
- A local development environment such as XAMPP.

### Step 1: Clone the Repository

```bash
git clone https://github.com/HadeelAbdAl-majeed/ylla-tasha.git
cd ylla-tasha
```

Repository access permissions may be required.

### Step 2: Install Backend Dependencies

```bash
composer install
```

### Step 3: Install Frontend Dependencies

```bash
npm install
```

### Step 4: Configure Environment Variables

For Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

For Linux or macOS:

```bash
cp .env.example .env
```

### Step 5: Generate Application Key

```bash
php artisan key:generate
```

### Step 6: Configure the Database

Create a MySQL database named:

```text
ylla_tasha
```

Update the database configuration in the .env file:

```env
APP_NAME="Ylla-Tasha"
APP_ENV=local
APP_DEBUG=true
APP_URL=http://127.0.0.1:8000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=ylla_tasha
DB_USERNAME=root
DB_PASSWORD=

SESSION_DRIVER=database
SESSION_DOMAIN=null
SESSION_SECURE_COOKIE=false
SESSION_SAME_SITE=lax

SANCTUM_STATEFUL_DOMAINS=127.0.0.1:8000,localhost:8000
```

These settings are intended for local development only.

### Step 7: Run Database Migrations and Seeders

```bash
php artisan migrate --seed
```

Optional local verification demonstration data:

```bash
php artisan db:seed --class=DemoVerificationSeeder
```

### Step 8: Build Frontend Assets

```bash
npm run build
```

Alternatively, use the Vite development server:

```bash
npm run dev
```

### Step 9: Start the Laravel Server

```bash
php artisan serve
```

### Step 10: Access the Application

Application:

```text
http://127.0.0.1:8000
```

Administrator login:

```text
http://127.0.0.1:8000/admin/login
```

Use the administrator account configured by the local AdminSeeder.

Development credentials must not be reused in production.

---

## 11. Security

The current implementation incorporates:

- Authentication middleware.
- Administrator authorization middleware.
- Laravel Sanctum.
- CSRF protection.
- Password hashing.
- Login rate limiting.
- Server-side input validation.
- Mass assignment protection.
- Session regeneration.
- Session invalidation on logout.
- Protected verification document downloads.
- Database transactions for selected operations.
- Foreign key constraints.
- Resource deletion restrictions.
- Soft deletes for selected entities.
- Safe rendering of dynamic frontend data.

Production deployment requires additional security testing, HTTPS, secure environment configuration, monitoring, and credential management.

---

## 12. UI/UX Design

The administrative interface uses a consistent visual identity inspired by Jordanian tourism, culture, landscapes, and heritage.

### Brand Colors

| Color | HEX |
|---|---|
| Dark Green | #0B392D |
| Primary Green | #197653 |
| Gold | #D9A441 |
| Cream | #F7F4ED |
| White | #FFFFFF |

### Interface Features

- Responsive administrative dashboard.
- Consistent sidebar and navigation.
- Unified statistics cards.
- Dynamic data tables.
- Search and filtering controls.
- Pagination.
- Modal-based management forms.
- Confirmation dialogs.
- Validation feedback.
- Loading states.
- Success and error notifications.
- Tourism-inspired login page.

---

## 13. Business Model

Ylla-Tasha is designed around a hybrid business model combining tourism discovery, a commercial marketplace, and a social community.

### Proposed Revenue Streams

- Business subscriptions.
- Booking commissions.
- Sponsored listings.
- Paid advertisements.
- Promotional business services.

### Proposed Subscription Plans

| Plan | Monthly Price | Booking Commission |
|---|---:|---:|
| Basic | Free | 10% |
| Pro | 15 JOD | 7% |
| Premium | 35 JOD | 4% |

These prices and commission rates represent the proposed business model and are subject to future refinement.

### Planned Payment Options

- Full online payment.
- Deposit payment.
- Payment on arrival.
- Free reservations.

Financial transaction processing and commission settlement are not yet fully implemented.

---

## 14. Future Development Roadmap

### Administrator

- Administrator profile and security settings.
- Platform settings management.
- Financial management.
- Subscription management.
- Advertisement management.
- Reports and moderation.
- Advanced analytics.
- Administrative audit logs.

### Customer

- Registration and login.
- Destination discovery.
- Advanced search and filtering.
- Service reservations.
- Favorites.
- Reviews and ratings.
- Booking history.
- Personalized recommendations.

### Business Owner

- Owner verification applications.
- Business dashboard.
- Business and service management.
- Availability management.
- Booking management.
- Revenue analytics.
- Subscription management.
- Wallet and withdrawal management.

### Go With Me

A social travel feature designed to connect people through shared experiences.

- Create community trips.
- Discover available trips.
- Submit participation requests.
- Accept or reject participation requests.
- Manage trip participants.
- Share trips.
- Report inappropriate content.

### AI-Powered Features

#### AI Budget Challenge

Generate personalized travel recommendations based on the user's budget, location, preferences, and number of participants.

#### Real-Time Trip Planner

Generate contextual travel plans based on available services, geographic locations, time constraints, preferences, and weather information.

#### Trip Personality

Personalize travel recommendations using user preferences and travel interests.

### External Integrations

- Stripe Test Mode.
- Weather API integration.
- AI model integration.
- Email notifications.
- QR-based booking check-in.
- Arabic and English localization.

These features represent planned development and should not be interpreted as completed functionality.

---

## 15. Testing and Quality Assurance

The following commands can be used to inspect and validate the application:

```bash
php artisan about
php artisan migrate:status
php artisan route:list
php artisan route:list --path=admin -v
php artisan route:list --path=api/admin -v
php artisan test
npm run build
```

### Testing Scope

- Administrator authentication.
- Unauthorized route access.
- Role-based authorization.
- CRUD operations.
- API responses.
- Input validation.
- Database relationships.
- Search and filtering.
- Pagination.
- Verification approval and rejection.
- Booking information retrieval.
- Responsive interface behavior.

Final test results should be recorded before deployment. The presence of a testing command does not indicate that all automated tests have been implemented or passed.

---

## 16. Project Status

| Module | Status |
|---|---|
| Database Design | Implemented |
| Models and Relationships | Implemented |
| Admin Authentication | Implemented |
| Admin Dashboard | Implemented |
| Users Management | Implemented |
| Categories Management | Implemented |
| Locations Management | Implemented |
| Businesses Management | Implemented |
| Services Management | Implemented |
| Verification Management | Implemented — Final Testing Required |
| Bookings Management | Implemented — Administrative Monitoring |
| Admin Settings | Planned |
| Customer Platform | Planned |
| Business Owner Dashboard | Planned |
| Payment Integration | Planned |
| AI Integration | Planned |
| Community Trips | Planned |
| Production Deployment | Planned |

---

## 17. Development Methodology

The project follows Agile development principles, including:

- Requirements analysis.
- Business analysis.
- Database design.
- UI/UX design.
- Incremental implementation.
- Version control.
- Task management.
- Testing and continuous improvement.

---

## 18. Academic Project

Ylla-Tasha is developed as a full-stack academic masterpiece project demonstrating practical software engineering concepts, including:

- Full-stack web development.
- Object-oriented programming.
- MVC architecture.
- Relational database design.
- Eloquent ORM.
- RESTful API development.
- Authentication and authorization.
- JavaScript API integration.
- Responsive UI/UX design.
- Business requirements analysis.

---

## 19. Repository

GitHub:

https://github.com/HadeelAbdAl-majeed/ylla-tasha

---

## 20. License

Developed for academic and educational purposes.

Formal licensing and production usage terms are to be determined.

---

**Ylla-Tasha | يلّا طشّة**

**Places • People • Experiences**

Discover Jordan. Experience More.