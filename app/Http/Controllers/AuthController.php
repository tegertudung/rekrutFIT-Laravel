<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\PasswordRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\AccountService;
use Illuminate\Contracts\View\View;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Password;
use Laravel\Sanctum\PersonalAccessToken;

final class AuthController extends Controller
{
    public function __construct(private readonly AccountService $accounts) {}

    public function register(RegisterRequest $request): JsonResponse|RedirectResponse
    {
        $user = $this->accounts->register(...$request->safe()->only('name', 'email', 'password'));
        if ($request->routeIs('api.register')) {
            return $this->token($user, $request->validated('device_name', 'API'), 201);
        }
        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return redirect()->intended(route('dashboard'));
    }

    public function login(LoginRequest $request): JsonResponse|RedirectResponse
    {
        $api = $request->routeIs('api.login');
        $user = $this->accounts->authenticate($request->credentials(), (string) $request->ip(), $api);
        if ($api) {
            return $this->token($user, $request->validated('device_name', 'API'));
        }
        $request->session()->regenerate();
        if ($user->isStaff()) {
            $request->session()->forget('url.intended');

            return to_route('dashboard');
        }

        return redirect()->intended(route('dashboard'));
    }

    private function token(User $user, string $device, int $status = 200): JsonResponse
    {
        $expires = now()->addMinutes((int) config('sanctum.expiration'));
        $abilities = ['account:read', 'applications:read'];
        if ($user->role === 'pelamar') {
            $abilities[] = 'applications:write';
        }
        if ($user->isStaff()) {
            $abilities[] = 'selection:write';
        }
        $token = $user->createToken($device, $abilities, $expires);

        return response()->json(['data' => ['user' => new UserResource($user), 'token' => $token->plainTextToken,
            'token_type' => 'Bearer', 'expires_at' => $expires->toIso8601String()]], $status);
    }

    public function dashboard(Request $request): RedirectResponse
    {
        return to_route($request->user()->isStaff() ? 'staff.index' : 'home');
    }

    public function current(Request $request): UserResource
    {
        return new UserResource($request->user());
    }

    public function logout(Request $request): Response|RedirectResponse
    {
        if ($request->routeIs('api.logout')) {
            $token = $request->user()->currentAccessToken();
            abort_unless($token instanceof PersonalAccessToken, 401);
            $token->delete();

            return response()->noContent();
        }
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return to_route('login');
    }

    public function forgot(PasswordRequest $request): RedirectResponse
    {
        Password::sendResetLink($request->safe()->only('email'));

        return back()->with('status', 'Jika akun terdaftar, tautan untuk mengganti kata sandi akan dikirim ke email Anda.');
    }

    public function resetForm(Request $request, string $token): View
    {
        return view('auth.form', ['page' => 'reset', 'token' => $token, 'email' => $request->string('email')->toString()]);
    }

    public function reset(PasswordRequest $request): RedirectResponse
    {
        $this->accounts->reset($request->safe()->only('token', 'email', 'password'));

        return to_route('login')->with('status','Kata sandi berhasil diperbarui. Silakan masuk kembali.');
    }
}
