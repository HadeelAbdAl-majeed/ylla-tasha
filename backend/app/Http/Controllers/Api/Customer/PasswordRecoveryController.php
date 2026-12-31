<?php
namespace App\Http\Controllers\Api\Customer;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Validation\ValidationException;

class PasswordRecoveryController extends Controller
{
    public function forgot(Request $request)
    {
        $data = $request->validate(['email'=>['required','email','max:255']]);
        try {
            Password::broker('users')->sendResetLink($data + ['role'=>'customer','status'=>'active'], function (User $user, string $token) {
                $url = rtrim(config('app.frontend_url'), '/') . '/reset-password#' . http_build_query(['token'=>$token,'email'=>$user->email]);
                Mail::raw("Reset your Ylla Tasha password within 60 minutes:\n".$url."\nIf you did not request this, ignore this message.", function ($message) use ($user) {
                    $message->to($user->email)->subject('Ylla Tasha - Password reset');
                });
            });
        } catch (\Throwable $error) {
            // Avoid logging the reset token or mail credentials.
            logger()->warning('Password recovery delivery failed', ['type'=>get_class($error)]);
        }
        return response()->json(['success'=>true,'message'=>'If eligible, a reset link will be sent.']);
    }

    public function reset(Request $request)
    {
        $data = $request->validate(['email'=>['required','email','max:255'],'token'=>['required','string','max:255'],'password'=>['required','string','min:8','max:72','confirmed']]);
        if (strlen($data['password']) > 72) {
            throw ValidationException::withMessages(['password'=>'Password exceeds 72 bytes.']);
        }
        $status = DB::transaction(function () use ($data) {
            $user = User::where('email',$data['email'])->where('role','customer')->where('status','active')->lockForUpdate()->first();
            if (!$user) return Password::INVALID_USER;
            return Password::broker('users')->reset($data + ['role'=>'customer','status'=>'active'], function (User $user, string $password) {
                $user->forceFill(['password'=>$password,'remember_token'=>Str::random(60)])->save();
                $user->tokens()->delete();
                if (config('session.driver') === 'database') {
                    DB::connection(config('session.connection'))->table(config('session.table','sessions'))->where('user_id',$user->id)->delete();
                }
                event(new PasswordReset($user));
            });
        });
        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages(['email'=>'Invalid or expired reset link.']);
        }
        return response()->json(['success'=>true]);
    }
}
