<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\Database\QueryException;

class GoogleAuthController extends Controller
{
    private const FLOW = 'google_auth.flow';
    private const PENDING = 'google_auth.pending';

    private function configured(): bool
    {
        return filled(config('google-auth.client_id')) && filled(config('google-auth.client_secret'))
            && filled(config('google-auth.redirect_uri')) && filled(config('google-auth.frontend_url'));
    }

    private function eligible(User $user): bool
    {
        // All active customers share one identity; owner access is separately
        // authorized by the owner middleware and never granted by Google sign-in.
        return $user->role === 'customer' && $user->status === 'active' && !$user->trashed();
    }

    private function beginSession(Request $request, User $user): void
    {
        abort_unless($this->eligible($user) && !Auth::guard('web')->check(), 403);
        $request->session()->forget([self::FLOW, self::PENDING]);
        Auth::guard('web')->login($user, false);
        $request->session()->regenerate();
    }

    private function url(array $context, string $result): string
    {
        // Only a configured frontend and fixed /login path are redirect targets.
        // Return/explore are data, not redirect locations; React applies its existing allowlist.
        return rtrim(config('google-auth.frontend_url'), '/').'/login?'.http_build_query([
            'google' => $result,
            'returnTo' => $context['returnTo'] ?? '/explore',
            'explore' => $context['explore'] ?? '/explore',
        ], '', '&', PHP_QUERY_RFC3986);
    }

    private function result(array $context, string $status)
    {
        return redirect()->away($this->url($context, $status))->header('Cache-Control', 'no-store')
            ->header('Referrer-Policy', 'no-referrer');
    }

    public function start(Request $request)
    {
        abort_unless($this->configured(), 503, 'Google sign-in is not configured.');
        abort_if(Auth::guard('web')->check(), 403);
        abort_unless($request->hasSession(), 419);
        $context = $request->validate([
            'returnTo' => 'nullable|string|max:1800', 'explore' => 'nullable|string|max:1800',
            'language' => 'nullable|in:en,ar',
        ]);
        $state = Str::random(64);
        $verifier = Str::random(64);
        $challenge = rtrim(strtr(base64_encode(hash('sha256', $verifier, true)), '+/', '-_'), '=');
        $request->session()->forget(self::PENDING);
        $request->session()->put(self::FLOW, [
            'state' => $state, 'verifier' => $verifier, 'expires' => time() + 600, 'context' => $context,
        ]);
        $url = 'https://accounts.google.com/o/oauth2/v2/auth?'.http_build_query([
            'client_id' => config('google-auth.client_id'),
            'redirect_uri' => config('google-auth.redirect_uri'),
            'response_type' => 'code', 'scope' => 'openid email profile',
            'state' => $state, 'code_challenge' => $challenge, 'code_challenge_method' => 'S256',
            'prompt' => 'select_account',
        ], '', '&', PHP_QUERY_RFC3986);
        return response()->json(['url' => $url])->header('Cache-Control', 'no-store');
    }

    public function callback(Request $request)
    {
        $flow = $request->session()->pull(self::FLOW);
        $context = is_array($flow) ? ($flow['context'] ?? []) : [];
        $state = $request->query('state');
        $code = $request->query('code');
        if (!$this->configured() || Auth::guard('web')->check() || !is_array($flow)
            || ($flow['expires'] ?? 0) < time() || !is_string($state)
            || !hash_equals($flow['state'], $state)) return $this->result($context, 'error');
        if ($request->query('error') === 'access_denied') return $this->result($context, 'cancelled');
        if (!is_string($code) || $code === '' || strlen($code) > 4096) return $this->result($context, 'error');

        try {
            // The authorization code is exchanged directly with Google over TLS.
            // The OpenID userinfo response is fetched with that server-issued access token.
            // No browser-supplied profile, access token or email is trusted.
            $token = Http::asForm()->acceptJson()->timeout(12)->withoutRedirecting()
                ->post('https://oauth2.googleapis.com/token', [
                    'code' => $code, 'client_id' => config('google-auth.client_id'),
                    'client_secret' => config('google-auth.client_secret'),
                    'redirect_uri' => config('google-auth.redirect_uri'),
                    'grant_type' => 'authorization_code', 'code_verifier' => $flow['verifier'],
                ]);
            $access = $token->json('access_token');
            if (!$token->successful() || !is_string($access) || $access === '') return $this->result($context, 'error');
            $response = Http::withToken($access)->acceptJson()->timeout(12)->withoutRedirecting()
                ->get('https://openidconnect.googleapis.com/v1/userinfo');
            $profile = $response->json();
            if (!$response->successful() || !is_array($profile)) return $this->result($context, 'error');
            $subject = $profile['sub'] ?? null;
            $email = is_string($profile['email'] ?? null) ? Str::lower(trim($profile['email'])) : '';
            // Allow only addresses for which Google is authoritative (Gmail / Workspace).
            if (!is_string($subject) || $subject === '' || strlen($subject) > 255
                || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 255
                || ($profile['email_verified'] ?? false) !== true
                || (!str_ends_with($email, '@gmail.com') && !filled($profile['hd'] ?? null))) {
                return $this->result($context, 'unverified');
            }
            $identity = DB::table('google_identities')->where('subject', $subject)->first();
            if ($identity) {
                $user = User::find($identity->user_id);
                if (!$user || !$this->eligible($user)) return $this->result($context, 'blocked');
                $this->beginSession($request, $user);
                return $this->result($context, 'success');
            }
            $existing = User::withTrashed()->where('email', $email)->first();
            if ($existing && (!$this->eligible($existing) || DB::table('google_identities')->where('user_id', $existing->id)->exists())) {
                return $this->result($context, 'blocked');
            }
            $request->session()->regenerate();
            $request->session()->put(self::PENDING, [
                'subject' => $subject, 'email' => $email,
                'first_name' => Str::limit(trim((string) ($profile['given_name'] ?? '')), 100, ''),
                'last_name' => Str::limit(trim((string) ($profile['family_name'] ?? '')), 100, ''),
                'user_id' => $existing?->id, 'expires' => time() + 600,
                'language' => ($context['language'] ?? 'en') === 'ar' ? 'ar' : 'en',
            ]);
            return $this->result($context, 'complete');
        } catch (\Throwable) {
            // Provider responses and access tokens must not be logged.
            return $this->result($context, 'error');
        }
    }

    private function pendingInfo(Request $request): array
    {
        abort_if(Auth::guard('web')->check(), 403);
        abort_unless($request->hasSession(), 419);
        $pending = $request->session()->get(self::PENDING);
        if (!is_array($pending) || ($pending['expires'] ?? 0) < time()) {
            $request->session()->forget(self::PENDING);
            abort(410, 'Google session expired.');
        }
        return $pending;
    }

    public function pending(Request $request)
    {
        $p = $this->pendingInfo($request);
        return response()->json([
            'mode' => $p['user_id'] ? 'link' : 'register',
            'email' => $p['email'], 'first_name' => $p['first_name'], 'last_name' => $p['last_name'],
        ])->header('Cache-Control', 'no-store');
    }

    public function cancel(Request $request)
    {
        if ($request->hasSession()) $request->session()->forget([self::PENDING, self::FLOW]);
        return response()->noContent();
    }

    public function complete(Request $request)
    {
        $p = $this->pendingInfo($request);
        if ($p['user_id']) {
            $fields = $request->validate(['password' => ['required', 'string', 'max:72']]);
        } else {
            $fields = $request->validate([
                'first_name' => ['required','string','max:100'],
                'last_name' => ['required','string','max:100'],
                'phone' => ['required','string','max:20','regex:/^[+0-9()\s-]{7,20}$/', function ($attribute, $value, $fail) {
                    if (strlen(preg_replace('/\D/', '', $value)) < 7) $fail('Invalid phone number.');
                }],
            ]);
        }
        try {
            $user = DB::transaction(function () use ($p, $fields) {
                if (DB::table('google_identities')->where('subject', $p['subject'])->exists()) abort(409);
                if ($p['user_id']) {
                    $user = User::withTrashed()->lockForUpdate()->find($p['user_id']);
                    abort_unless($user && $this->eligible($user) && Str::lower($user->email) === $p['email'], 403);
                    if (!Hash::check($fields['password'], $user->password)) {
                        throw ValidationException::withMessages(['password' => 'Invalid password.']);
                    }
                    abort_if(DB::table('google_identities')->where('user_id', $user->id)->exists(), 409);
                } else {
                    abort_if(User::withTrashed()->where('email', $p['email'])->exists(), 409);
                    $user = User::create([
                        'first_name' => $fields['first_name'], 'last_name' => $fields['last_name'],
                        'email' => $p['email'], 'phone' => $fields['phone'],
                        'password' => Str::random(48), 'preferred_language' => $p['language'],
                    ]);
                    $user->refresh();
                    abort_unless($this->eligible($user), 403);
                }
                $user->forceFill(['email_verified_at' => $user->email_verified_at ?? now()])->save();
                DB::table('google_identities')->insert([
                    'user_id' => $user->id, 'subject' => $p['subject'], 'created_at' => now(), 'updated_at' => now(),
                ]);
                return $user;
            });
        } catch (QueryException) {
            abort(409, 'Unable to link this account. Restart Google sign-in.');
        }
        $this->beginSession($request, $user);
        return response()->json(['success' => true])->header('Cache-Control', 'no-store');
    }
}
