<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class GoogleAuthFlowTest extends TestCase
{
    use RefreshDatabase { refreshDatabase as private refreshIsolatedDatabase; }

    public function refreshDatabase(): void
    {
        $name = DB::connection()->getDatabaseName();
        if (!app()->environment('testing') || ($name !== ':memory:' && !str_ends_with($name, '_testing'))) {
            throw new \RuntimeException('Refusing to run Google auth tests outside an isolated *_testing database.');
        }
        $this->refreshIsolatedDatabase();
    }

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'google-auth.client_id' => 'test-client', 'google-auth.client_secret' => 'test-secret',
            'google-auth.redirect_uri' => 'http://localhost:8000/auth/google/callback',
            'google-auth.frontend_url' => 'http://localhost:5173',
        ]);
        $this->withHeader('Origin', 'http://localhost:5173');
        Http::preventStrayRequests();
    }

    private function flow(string $state = 'test-state'): array
    {
        return ['state' => $state, 'verifier' => str_repeat('v', 64), 'expires' => time() + 600,
            'context' => ['returnTo' => '/experiences/12', 'language' => 'en']];
    }

    private function provider(array $overrides = []): void
    {
        Http::fake([
            'https://oauth2.googleapis.com/token' => Http::response(['access_token' => 'provider-token']),
            'https://openidconnect.googleapis.com/v1/userinfo' => Http::response(array_replace([
                'sub' => '123456789', 'email' => 'google-test@gmail.com', 'email_verified' => true,
                'given_name' => 'Google', 'family_name' => 'Customer',
            ], $overrides)),
        ]);
    }

    public function test_start_creates_state_and_pkce_and_uses_google_url(): void
    {
        $response = $this->postJson('/api/auth/google/start', ['returnTo' => '/experiences/12']);
        $response->assertOk()->assertSessionHas('google_auth.flow');
        $url = parse_url($response->json('url'));
        $this->assertSame('accounts.google.com', $url['host']);
        parse_str($url['query'], $params);
        $this->assertSame('S256', $params['code_challenge_method']);
        $this->assertSame(64, strlen($params['state']));
        $this->assertGuest('web');
    }

    public function test_invalid_state_is_rejected_without_contacting_google(): void
    {
        $this->withSession(['google_auth.flow' => $this->flow()])
            ->get('/auth/google/callback?state=bad&code=mock-code')
            ->assertRedirect('http://localhost:5173/login?google=error&returnTo=%2Fexperiences%2F12&explore=%2Fexplore');
        Http::assertNothingSent();
        $this->assertGuest('web');
    }

    public function test_unverified_email_is_rejected(): void
    {
        $this->provider(['email_verified' => false]);
        $response = $this->withSession(['google_auth.flow' => $this->flow()])
            ->get('/auth/google/callback?state=test-state&code=mock-code');
        $this->assertStringContainsString('google=unverified', $response->headers->get('Location'));
        $this->assertDatabaseMissing('users', ['email' => 'google-test@gmail.com']);
        $this->assertGuest('web');
    }

    public function test_new_google_account_requires_phone_then_creates_one_identity(): void
    {
        $this->provider();
        $response = $this->withSession(['google_auth.flow' => $this->flow()])
            ->get('/auth/google/callback?state=test-state&code=mock-code');
        $this->assertStringContainsString('google=complete', $response->headers->get('Location'));
        $this->assertDatabaseMissing('users', ['email' => 'google-test@gmail.com']);
        $this->getJson('/api/auth/google/pending')->assertOk()->assertJsonPath('mode', 'register');
        $this->postJson('/api/auth/google/complete', ['first_name' => 'Google','last_name' => 'Customer'])->assertUnprocessable();
        $this->postJson('/api/auth/google/complete', [
            'first_name' => 'Google', 'last_name' => 'Customer', 'phone' => '+962790000000',
        ])->assertOk()->assertJsonPath('success', true);
        $user = User::where('email', 'google-test@gmail.com')->firstOrFail();
        $this->assertAuthenticatedAs($user, 'web');
        $this->assertNotNull($user->email_verified_at);
        $this->assertDatabaseHas('google_identities', ['user_id' => $user->id, 'subject' => '123456789']);
        $this->assertSame(1, User::where('email', $user->email)->count());
    }

    public function test_existing_customer_requires_correct_password_before_linking(): void
    {
        $existing = User::create([
            'first_name'=>'Existing','last_name'=>'Customer','email'=>'google-test@gmail.com',
            'phone'=>'+962790000001','password'=>'TestPassword123!',
        ]);
        $this->provider();
        $this->withSession(['google_auth.flow' => $this->flow()])
            ->get('/auth/google/callback?state=test-state&code=mock-code');
        $this->getJson('/api/auth/google/pending')->assertOk()->assertJsonPath('mode', 'link');
        $this->postJson('/api/auth/google/complete', ['password'=>'wrong'])->assertUnprocessable();
        $this->assertDatabaseMissing('google_identities', ['user_id'=>$existing->id]);
        $this->postJson('/api/auth/google/complete', ['password'=>'TestPassword123!'])->assertOk();
        $this->assertAuthenticatedAs($existing, 'web');
        $this->assertSame(1, User::where('email', $existing->email)->count());
    }

    public function test_linked_approved_owner_can_use_shared_google_login(): void
    {
        $user = User::create([
            'first_name'=>'Linked','last_name'=>'Owner','email'=>'google-test@gmail.com',
            'phone'=>'+962790000002','password'=>'TestPassword123!',
        ]);
        $user->forceFill(['owner_status'=>'approved'])->save();
        DB::table('google_identities')->insert(['user_id'=>$user->id,'subject'=>'123456789','created_at'=>now(),'updated_at'=>now()]);
        $this->provider();
        $flow = $this->flow();
        $flow['context']['returnTo'] = '/account/owner-application?portal=owner';
        $response = $this->withSession(['google_auth.flow'=>$flow])->get('/auth/google/callback?state=test-state&code=mock-code');
        $this->assertStringContainsString('google=success', $response->headers->get('Location'));
        $this->assertStringContainsString('returnTo=%2Faccount%2Fowner-application%3Fportal%3Downer', $response->headers->get('Location'));
        $this->assertAuthenticatedAs($user, 'web');
        $this->assertSame('approved', $user->fresh()->owner_status);
    }

    public function test_pending_owner_google_sign_in_does_not_grant_owner_access(): void
    {
        $user = User::create([
            'first_name'=>'Pending','last_name'=>'Owner','email'=>'google-test@gmail.com',
            'phone'=>'+962790000002','password'=>'TestPassword123!',
        ]);
        $user->forceFill(['owner_status'=>'pending'])->save();
        DB::table('google_identities')->insert(['user_id'=>$user->id,'subject'=>'123456789','created_at'=>now(),'updated_at'=>now()]);
        $this->provider();
        $response = $this->withSession(['google_auth.flow'=>$this->flow()])->get('/auth/google/callback?state=test-state&code=mock-code');
        $this->assertStringContainsString('google=success', $response->headers->get('Location'));
        $this->assertAuthenticatedAs($user, 'web');
        $this->assertSame('pending', $user->fresh()->owner_status);
        $this->getJson('/api/owner/me')->assertForbidden();
    }

    public function test_linked_user_can_sign_in_without_password_and_admin_is_rejected(): void
    {
        $user = User::create([
            'first_name'=>'Linked','last_name'=>'Customer','email'=>'google-test@gmail.com',
            'phone'=>'+962790000002','password'=>'TestPassword123!',
        ]);
        DB::table('google_identities')->insert(['user_id'=>$user->id,'subject'=>'123456789','created_at'=>now(),'updated_at'=>now()]);
        $this->provider();
        $response = $this->withSession(['google_auth.flow'=>$this->flow()])->get('/auth/google/callback?state=test-state&code=mock-code');
        $this->assertStringContainsString('google=success',$response->headers->get('Location'));
        $this->assertAuthenticatedAs($user,'web');
        auth('web')->logout();
        $user->forceFill(['role'=>'admin'])->save();
        $response = $this->withSession(['google_auth.flow'=>$this->flow()])->get('/auth/google/callback?state=test-state&code=mock-code');
        $this->assertStringContainsString('google=blocked',$response->headers->get('Location'));
        $this->assertGuest('web');
    }
}
