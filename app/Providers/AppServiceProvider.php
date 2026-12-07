<?php

namespace App\Providers;

use App\Exceptions\GeneralException;
use App\Helpers\AccessHelper;
use App\Helpers\GeneralHelper;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Session;
use Illuminate\Support\ServiceProvider;
use Inertia\ExceptionResponse;
use Inertia\Inertia;
use Laravel\Sanctum\PersonalAccessToken;
use Laravel\Sanctum\Sanctum;

class AppServiceProvider extends ServiceProvider
{
    /**
     * All of the container singletons that should be registered.
     *
     * @var array
     */
    public $singletons = [
        'general' => GeneralHelper::class,
        'access' => AccessHelper::class,
    ];

    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // define gate
        $accesses = config('access.lists');

        // loop $accesses
        foreach ($accesses as $access) {

            // loop $accesses
            foreach ($access['permissions'] as $permission) {
                Gate::define($access['code'], function () use ($access) {
                    if (!Auth::check()) {
                        return false;
                    }

                    return AccessHelper::hasAccess(Session::get('site_id'), Auth::id(), $access['code']);
                });

                Gate::define($access['code'] . '-' . $permission, function () use ($access, $permission) {
                    if (!Auth::check()) {
                        return false;
                    }

                    return AccessHelper::isAllowed(siteId: Session::get('site_id'), userId: Auth::id(), menuCode: $access['code'], permission: $permission);
                });
            }
        }

        // sanctum
        Sanctum::usePersonalAccessTokenModel(PersonalAccessToken::class);

        // inertia js
        Inertia::handleExceptionsUsing(function (ExceptionResponse $response) {
            if ($response->request->is('api/*')) {
                return $response->toResponse($response->request);
            }

            if ($response->exception instanceof GeneralException) {
                Log::channel('app-track')->error("{$response->exception->getHttpStatusCode()} - {$response->exception->getHttpStatusMessage()}", $response->exception->context());
                return back()->withErrors([
                    "error" => $response->exception->getMessage(),
                ]);
            }

            // development environment
            if (app()->environment(['local', 'testing']) && in_array($response->statusCode(), [500, 503, 404, 403])) {
                return back()->withErrors([
                    "error" => $response->exception->getMessage(),
                ]);
            }

            // production environment
            if (app()->environment(['production']) && in_array($response->statusCode(), [500, 503, 404, 403])) {
                $message = !app()->environment(['local', 'testing']) ? 'Something went wrong. Please try again later.' : $response->exception->getMessage();

                return $response->render('error-page', [
                    'status' => $response->statusCode(),
                    'message' => $message,
                ])->withSharedData()->toResponse($response->request)
                    ->setStatusCode($response->statusCode());
            }

            if ($response->statusCode() === 419) {
                return back()->with([
                    'status' => $response->statusCode(),
                    'message' => 'The page expired, please try again.',
                ]);
            }
        });
    }
}
