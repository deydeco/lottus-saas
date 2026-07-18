<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProfileUpdateRequest;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Redirect;
use Inertia\Inertia;
use Inertia\Response;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\JsonResponse;
use App\Models\User;

class ProfileController extends Controller
{
    /**
     * Display the user's profile form.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('Profile/Edit', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => session('status'),
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $request->user()->fill($request->validated());

        if ($request->user()->isDirty('email')) {
            $request->user()->email_verified_at = null;
        }

        $request->user()->save();

        return Redirect::route('profile.edit');
    }

    /**
     * Delete the user's account.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return Redirect::to('/');
    }

    public function changeLang(Request $request): JsonResponse {
        Auth::user()->update([
            "language" => $request->input('lang')
        ]);

        return response()->json(['success' => true]);
    }

    public function loadLang(Request $request): JsonResponse {
        $user = Auth::user();
        return response()->json(['success' => true, 'user' => $user]);
    }

    public function uploadLogo(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'logo' => 'required|image|mimes:jpeg,png,jpg,gif|max:2048',
        ]);

        if ($validator->fails()) {
            return response()->json(['success' => false, 'message' => $validator->errors()], 400);
        }

        if ($request->hasFile('logo')) {
            $file = $request->file('logo');

            $fileName = Auth::user()->id . '.jpg';

            $destinationPath = base_path('resources/img/users/user-min');

            try {
                $file->move($destinationPath, $fileName);

                return response()->json([
                    'success' => true,
                    'message' => 'Image saved successfully',
                    'path' => 'resources/img/users/user-min/' . $fileName
                ], 200);

            } catch (\Exception $e) {
                return response()->json(['success' => false, 'error' => 'The image could not be saved, please try again.'], 500);
            }
        } else {
            return response()->json([
                    'success' => false,
                    'message' => 'Image not found',
                    'path' => 'resources/img/users/user-min/' . $fileName
                ], 200);
        }
    }
}
