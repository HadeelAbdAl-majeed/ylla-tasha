# Ylla Tasha API Reference

Framework: Laravel 12
Authentication: Laravel Sanctum
API endpoints: 168

## Authentication

SPA clients use session cookies and CSRF protection.
Initialize CSRF using GET /sanctum/csrf-cookie.

## Route Inventory

| Method | Endpoint | Controller |
| --- | --- | --- |
| GET, HEAD | /api/admin/advertisements | App\Http\Controllers\Api\Finance\MonetizationController@adminAds |
| PATCH | /api/admin/advertisements/{ad} | App\Http\Controllers\Api\Finance\MonetizationController@moderate |
| GET, HEAD | /api/admin/ai-plans | App\Http\Controllers\Api\Admin\OperationsController@plans |
| GET, HEAD | /api/admin/availability-slots | App\Http\Controllers\Api\Admin\OperationsController@slots |
| GET, HEAD | /api/admin/bookings | App\Http\Controllers\Api\Admin\BookingController@index |
| GET, HEAD | /api/admin/bookings/{booking} | App\Http\Controllers\Api\Admin\BookingController@show |
| GET, HEAD | /api/admin/businesses | App\Http\Controllers\Api\Admin\BusinessController@index |
| POST | /api/admin/businesses | App\Http\Controllers\Api\Admin\BusinessController@store |
| GET, HEAD | /api/admin/businesses/{business} | App\Http\Controllers\Api\Admin\BusinessController@show |
| PUT, PATCH | /api/admin/businesses/{business} | App\Http\Controllers\Api\Admin\BusinessController@update |
| DELETE | /api/admin/businesses/{business} | App\Http\Controllers\Api\Admin\BusinessController@destroy |
| GET, HEAD | /api/admin/categories | App\Http\Controllers\Api\Admin\CategoryController@index |
| POST | /api/admin/categories | App\Http\Controllers\Api\Admin\CategoryController@store |
| GET, HEAD | /api/admin/categories/{category} | App\Http\Controllers\Api\Admin\CategoryController@show |
| PUT, PATCH | /api/admin/categories/{category} | App\Http\Controllers\Api\Admin\CategoryController@update |
| DELETE | /api/admin/categories/{category} | App\Http\Controllers\Api\Admin\CategoryController@destroy |
| GET, HEAD | /api/admin/dashboard | App\Http\Controllers\Api\Admin\DashboardController@index |
| POST | /api/admin/finance/bookings/{booking}/refund | App\Http\Controllers\Api\Finance\FinancialController@refund |
| POST | /api/admin/finance/bookings/{booking}/settle | App\Http\Controllers\Api\Finance\FinancialController@settle |
| GET, HEAD | /api/admin/finance/ledger | App\Http\Controllers\Api\Admin\OperationsController@ledger |
| GET, HEAD | /api/admin/finance/payments | App\Http\Controllers\Api\Admin\OperationsController@payments |
| GET, HEAD | /api/admin/finance/refunds | App\Http\Controllers\Api\Admin\OperationsController@refunds |
| GET, HEAD | /api/admin/finance/withdrawals | App\Http\Controllers\Api\Finance\FinancialController@adminWithdrawals |
| PATCH | /api/admin/finance/withdrawals/{withdrawal} | App\Http\Controllers\Api\Finance\FinancialController@decide |
| GET, HEAD | /api/admin/locations | App\Http\Controllers\Api\Admin\LocationController@index |
| POST | /api/admin/locations | App\Http\Controllers\Api\Admin\LocationController@store |
| GET, HEAD | /api/admin/locations/{location} | App\Http\Controllers\Api\Admin\LocationController@show |
| PUT, PATCH | /api/admin/locations/{location} | App\Http\Controllers\Api\Admin\LocationController@update |
| DELETE | /api/admin/locations/{location} | App\Http\Controllers\Api\Admin\LocationController@destroy |
| GET, HEAD | /api/admin/me | Closure |
| GET, HEAD | /api/admin/offers | App\Http\Controllers\Api\Admin\OperationsController@offers |
| GET, HEAD | /api/admin/operations/overview | App\Http\Controllers\Api\Admin\OperationsController@overview |
| GET, HEAD | /api/admin/reports | App\Http\Controllers\Api\Community\CommunityController@adminReports |
| PATCH | /api/admin/reports/{report} | App\Http\Controllers\Api\Community\CommunityController@decide |
| GET, HEAD | /api/admin/reviews | App\Http\Controllers\Api\Community\CommunityController@adminReviews |
| PATCH | /api/admin/reviews/{review}/status | App\Http\Controllers\Api\Community\CommunityController@moderate |
| GET, HEAD | /api/admin/services | App\Http\Controllers\Api\Admin\ServiceController@index |
| POST | /api/admin/services | App\Http\Controllers\Api\Admin\ServiceController@store |
| GET, HEAD | /api/admin/services/{service} | App\Http\Controllers\Api\Admin\ServiceController@show |
| PUT, PATCH | /api/admin/services/{service} | App\Http\Controllers\Api\Admin\ServiceController@update |
| DELETE | /api/admin/services/{service} | App\Http\Controllers\Api\Admin\ServiceController@destroy |
| GET, HEAD | /api/admin/subscription-plans | App\Http\Controllers\Api\Admin\OperationsController@subscriptionPlans |
| PATCH | /api/admin/subscription-plans/{plan} | App\Http\Controllers\Api\Admin\OperationsController@updatePlan |
| GET, HEAD | /api/admin/subscriptions | App\Http\Controllers\Api\Finance\MonetizationController@adminSubscriptions |
| GET, HEAD | /api/admin/trips | App\Http\Controllers\Api\Community\TripController@adminIndex |
| PATCH | /api/admin/trips/{trip}/cancel | App\Http\Controllers\Api\Community\TripController@adminCancel |
| GET, HEAD | /api/admin/users | App\Http\Controllers\Api\Admin\UserController@index |
| POST | /api/admin/users | App\Http\Controllers\Api\Admin\UserController@store |
| GET, HEAD | /api/admin/users/{user} | App\Http\Controllers\Api\Admin\UserController@show |
| PUT, PATCH | /api/admin/users/{user} | App\Http\Controllers\Api\Admin\UserController@update |
| DELETE | /api/admin/users/{user} | App\Http\Controllers\Api\Admin\UserController@destroy |
| GET, HEAD | /api/admin/verifications | App\Http\Controllers\Api\Admin\VerificationController@index |
| GET, HEAD | /api/admin/verifications/{verification} | App\Http\Controllers\Api\Admin\VerificationController@show |
| PATCH | /api/admin/verifications/{verification}/approve | App\Http\Controllers\Api\Admin\VerificationController@approve |
| GET, HEAD | /api/admin/verifications/{verification}/documents/{document} | App\Http\Controllers\Api\Admin\VerificationController@downloadDocument |
| PATCH | /api/admin/verifications/{verification}/reject | App\Http\Controllers\Api\Admin\VerificationController@reject |
| DELETE | /api/customer/account | App\Http\Controllers\Api\Customer\AccountController@destroy |
| POST | /api/customer/bookings | App\Http\Controllers\Api\Customer\BookingController@store |
| GET, HEAD | /api/customer/bookings | App\Http\Controllers\Api\Customer\BookingController@index |
| POST | /api/customer/bookings/preview | App\Http\Controllers\Api\Customer\BookingController@preview |
| GET, HEAD | /api/customer/bookings/{booking} | App\Http\Controllers\Api\Customer\BookingController@show |
| PATCH | /api/customer/bookings/{booking}/cancel | App\Http\Controllers\Api\Customer\BookingController@cancel |
| POST | /api/customer/bookings/{booking}/pay | App\Http\Controllers\Api\Finance\FinancialController@pay |
| POST | /api/customer/bookings/{booking}/review | App\Http\Controllers\Api\Community\CommunityController@createReview |
| GET, HEAD | /api/customer/favorites | App\Http\Controllers\Api\Community\CommunityController@favorites |
| PUT | /api/customer/favorites/{type}/{id} | App\Http\Controllers\Api\Community\CommunityController@saveFavorite |
| DELETE | /api/customer/favorites/{type}/{id} | App\Http\Controllers\Api\Community\CommunityController@deleteFavorite |
| POST | /api/customer/login | App\Http\Controllers\Api\Customer\AuthController@login |
| POST | /api/customer/logout | App\Http\Controllers\Api\Customer\AuthController@logout |
| GET, HEAD | /api/customer/me | App\Http\Controllers\Api\Customer\AuthController@me |
| GET, HEAD | /api/customer/owner-application | App\Http\Controllers\Api\Customer\OwnerApplicationController@show |
| POST | /api/customer/owner-application | App\Http\Controllers\Api\Customer\OwnerApplicationController@store |
| GET, HEAD | /api/customer/payments | App\Http\Controllers\Api\Finance\FinancialController@payments |
| GET, HEAD | /api/customer/plans | App\Http\Controllers\Api\Planner\PlannerController@index |
| POST | /api/customer/plans | App\Http\Controllers\Api\Planner\PlannerController@generate |
| GET, HEAD | /api/customer/plans/{plan} | App\Http\Controllers\Api\Planner\PlannerController@show |
| DELETE | /api/customer/plans/{plan} | App\Http\Controllers\Api\Planner\PlannerController@destroy |
| PATCH | /api/customer/plans/{plan}/save | App\Http\Controllers\Api\Planner\PlannerController@save |
| GET, HEAD | /api/customer/profile | App\Http\Controllers\Api\Customer\ProfileController@show |
| PATCH | /api/customer/profile | App\Http\Controllers\Api\Customer\ProfileController@update |
| POST | /api/customer/profile/avatar | App\Http\Controllers\Api\Customer\ProfileController@uploadAvatar |
| DELETE | /api/customer/profile/avatar | App\Http\Controllers\Api\Customer\ProfileController@deleteAvatar |
| PATCH | /api/customer/profile/email | App\Http\Controllers\Api\Customer\ContactController@updateEmail |
| PUT | /api/customer/profile/password | App\Http\Controllers\Api\Customer\ProfileController@changePassword |
| PATCH | /api/customer/profile/phone | App\Http\Controllers\Api\Customer\ContactController@updatePhone |
| POST | /api/customer/register | App\Http\Controllers\Api\Customer\AuthController@register |
| GET, HEAD | /api/customer/reports | App\Http\Controllers\Api\Community\CommunityController@reports |
| POST | /api/customer/reports | App\Http\Controllers\Api\Community\CommunityController@report |
| GET, HEAD | /api/customer/reviews | App\Http\Controllers\Api\Community\CommunityController@reviews |
| PUT | /api/customer/reviews/{review} | App\Http\Controllers\Api\Community\CommunityController@updateReview |
| GET, HEAD | /api/customer/trip-participations | App\Http\Controllers\Api\Community\TripController@joined |
| GET, HEAD | /api/customer/trips | App\Http\Controllers\Api\Community\TripController@mine |
| POST | /api/customer/trips | App\Http\Controllers\Api\Community\TripController@store |
| PUT | /api/customer/trips/{trip} | App\Http\Controllers\Api\Community\TripController@update |
| PATCH | /api/customer/trips/{trip}/cancel | App\Http\Controllers\Api\Community\TripController@cancel |
| PATCH | /api/customer/trips/{trip}/complete | App\Http\Controllers\Api\Community\TripController@complete |
| POST | /api/customer/trips/{trip}/join | App\Http\Controllers\Api\Community\TripController@join |
| GET, HEAD | /api/customer/trips/{trip}/participants | App\Http\Controllers\Api\Community\TripController@participants |
| PATCH | /api/customer/trips/{trip}/participants/{participant} | App\Http\Controllers\Api\Community\TripController@decide |
| PATCH | /api/customer/trips/{trip}/withdraw | App\Http\Controllers\Api\Community\TripController@withdraw |
| GET, HEAD | /api/discovery/advertisements | App\Http\Controllers\Api\Finance\MonetizationController@publicAds |
| GET, HEAD | /api/discovery/businesses | App\Http\Controllers\Api\Discovery\DiscoveryController@businessIndex |
| GET, HEAD | /api/discovery/businesses/{business} | App\Http\Controllers\Api\Discovery\DiscoveryController@businessShow |
| GET, HEAD | /api/discovery/businesses/{business}/reviews | App\Http\Controllers\Api\Discovery\DiscoveryController@reviews |
| GET, HEAD | /api/discovery/categories | App\Http\Controllers\Api\Discovery\DiscoveryController@categories |
| GET, HEAD | /api/discovery/home | App\Http\Controllers\Api\Discovery\DiscoveryController@home |
| GET, HEAD | /api/discovery/locations | App\Http\Controllers\Api\Discovery\DiscoveryController@locations |
| GET, HEAD | /api/discovery/offers | App\Http\Controllers\Api\Discovery\DiscoveryController@offerIndex |
| GET, HEAD | /api/discovery/services | App\Http\Controllers\Api\Discovery\DiscoveryController@serviceIndex |
| GET, HEAD | /api/discovery/services/{service} | App\Http\Controllers\Api\Discovery\DiscoveryController@serviceShow |
| GET, HEAD | /api/discovery/services/{service}/availability | App\Http\Controllers\Api\Discovery\DiscoveryController@availability |
| GET, HEAD | /api/discovery/subscription-plans | App\Http\Controllers\Api\Finance\MonetizationController@plans |
| GET, HEAD | /api/discovery/trips | App\Http\Controllers\Api\Community\TripController@index |
| GET, HEAD | /api/discovery/trips/{trip} | App\Http\Controllers\Api\Community\TripController@show |
| GET, HEAD | /api/owner/bookings | App\Http\Controllers\Api\Owner\BookingController@index |
| GET, HEAD | /api/owner/bookings/{booking} | App\Http\Controllers\Api\Owner\BookingController@show |
| PATCH | /api/owner/bookings/{booking}/cancel | App\Http\Controllers\Api\Owner\BookingController@cancel |
| PATCH | /api/owner/bookings/{booking}/check-in | App\Http\Controllers\Api\Owner\BookingController@checkIn |
| PATCH | /api/owner/bookings/{booking}/complete | App\Http\Controllers\Api\Owner\BookingController@complete |
| GET, HEAD | /api/owner/business-options | App\Http\Controllers\Api\Owner\BusinessOptionsController@index |
| GET, HEAD | /api/owner/businesses | App\Http\Controllers\Api\Owner\BusinessController@index |
| POST | /api/owner/businesses | App\Http\Controllers\Api\Owner\BusinessController@store |
| GET, HEAD | /api/owner/businesses/{business} | App\Http\Controllers\Api\Owner\BusinessController@show |
| PUT, PATCH | /api/owner/businesses/{business} | App\Http\Controllers\Api\Owner\BusinessController@update |
| DELETE | /api/owner/businesses/{business} | App\Http\Controllers\Api\Owner\BusinessController@destroy |
| GET, HEAD | /api/owner/businesses/{business}/advertisements | App\Http\Controllers\Api\Finance\MonetizationController@ads |
| POST | /api/owner/businesses/{business}/advertisements | App\Http\Controllers\Api\Finance\MonetizationController@createAd |
| POST | /api/owner/businesses/{business}/advertisements/{ad}/pay | App\Http\Controllers\Api\Finance\MonetizationController@payAd |
| GET, HEAD | /api/owner/businesses/{business}/media | App\Http\Controllers\Api\Owner\CatalogController@index |
| POST | /api/owner/businesses/{business}/media | App\Http\Controllers\Api\Owner\CatalogController@save |
| GET, HEAD | /api/owner/businesses/{business}/media/{record} | App\Http\Controllers\Api\Owner\CatalogController@show |
| PUT | /api/owner/businesses/{business}/media/{record} | App\Http\Controllers\Api\Owner\CatalogController@save |
| DELETE | /api/owner/businesses/{business}/media/{record} | App\Http\Controllers\Api\Owner\CatalogController@destroy |
| GET, HEAD | /api/owner/businesses/{business}/offers | App\Http\Controllers\Api\Owner\CatalogController@index |
| POST | /api/owner/businesses/{business}/offers | App\Http\Controllers\Api\Owner\CatalogController@save |
| GET, HEAD | /api/owner/businesses/{business}/offers/{record} | App\Http\Controllers\Api\Owner\CatalogController@show |
| PUT | /api/owner/businesses/{business}/offers/{record} | App\Http\Controllers\Api\Owner\CatalogController@save |
| DELETE | /api/owner/businesses/{business}/offers/{record} | App\Http\Controllers\Api\Owner\CatalogController@destroy |
| GET, HEAD | /api/owner/businesses/{business}/services | App\Http\Controllers\Api\Owner\CatalogController@index |
| POST | /api/owner/businesses/{business}/services | App\Http\Controllers\Api\Owner\CatalogController@save |
| GET, HEAD | /api/owner/businesses/{business}/services/{record} | App\Http\Controllers\Api\Owner\CatalogController@show |
| PUT | /api/owner/businesses/{business}/services/{record} | App\Http\Controllers\Api\Owner\CatalogController@save |
| DELETE | /api/owner/businesses/{business}/services/{record} | App\Http\Controllers\Api\Owner\CatalogController@destroy |
| GET, HEAD | /api/owner/businesses/{business}/services/{service}/media | App\Http\Controllers\Api\Owner\CatalogController@index |
| POST | /api/owner/businesses/{business}/services/{service}/media | App\Http\Controllers\Api\Owner\CatalogController@save |
| GET, HEAD | /api/owner/businesses/{business}/services/{service}/media/{record} | App\Http\Controllers\Api\Owner\CatalogController@show |
| PUT | /api/owner/businesses/{business}/services/{service}/media/{record} | App\Http\Controllers\Api\Owner\CatalogController@save |
| DELETE | /api/owner/businesses/{business}/services/{service}/media/{record} | App\Http\Controllers\Api\Owner\CatalogController@destroy |
| GET, HEAD | /api/owner/businesses/{business}/services/{service}/slots | App\Http\Controllers\Api\Owner\CatalogController@index |
| POST | /api/owner/businesses/{business}/services/{service}/slots | App\Http\Controllers\Api\Owner\CatalogController@save |
| GET, HEAD | /api/owner/businesses/{business}/services/{service}/slots/{record} | App\Http\Controllers\Api\Owner\CatalogController@show |
| PUT | /api/owner/businesses/{business}/services/{service}/slots/{record} | App\Http\Controllers\Api\Owner\CatalogController@save |
| DELETE | /api/owner/businesses/{business}/services/{service}/slots/{record} | App\Http\Controllers\Api\Owner\CatalogController@destroy |
| PATCH | /api/owner/businesses/{business}/status | App\Http\Controllers\Api\Owner\BusinessController@updateStatus |
| GET, HEAD | /api/owner/businesses/{business}/subscriptions | App\Http\Controllers\Api\Finance\MonetizationController@subscriptions |
| POST | /api/owner/businesses/{business}/subscriptions | App\Http\Controllers\Api\Finance\MonetizationController@subscribe |
| GET, HEAD | /api/owner/businesses/{business}/verifications | App\Http\Controllers\Api\Owner\BusinessVerificationController@index |
| POST | /api/owner/businesses/{business}/verifications | App\Http\Controllers\Api\Owner\BusinessVerificationController@store |
| GET, HEAD | /api/owner/businesses/{business}/wallet | App\Http\Controllers\Api\Finance\FinancialController@wallet |
| GET, HEAD | /api/owner/businesses/{business}/withdrawals | App\Http\Controllers\Api\Finance\FinancialController@withdrawals |
| POST | /api/owner/businesses/{business}/withdrawals | App\Http\Controllers\Api\Finance\FinancialController@withdraw |
| GET, HEAD | /api/owner/dashboard | App\Http\Controllers\Api\Owner\DashboardController@index |
| POST | /api/owner/login | App\Http\Controllers\Api\Owner\AuthController@login |
| POST | /api/owner/logout | App\Http\Controllers\Api\Owner\AuthController@logout |
| GET, HEAD | /api/owner/me | App\Http\Controllers\Api\Owner\AuthController@me |
| GET, HEAD | /api/owner/reviews | App\Http\Controllers\Api\Community\CommunityController@ownerReviews |
| PUT | /api/owner/reviews/{review}/reply | App\Http\Controllers\Api\Community\CommunityController@reply |
| GET, HEAD | /api/user | Closure |
