<?php

namespace App\Http\Requests\Owner;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class BusinessRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user
            && $user->role === 'customer'
            && $user->status === 'active'
            && $user->owner_status === 'approved';
    }

    public function rules(): array
    {
        $required = $this->isMethod('POST')
            ? 'required'
            : 'sometimes';

        return [
            'name_en' => [$required, 'required', 'string', 'max:200'],
            'name_ar' => ['sometimes', 'nullable', 'string', 'max:200'],

            'category_id' => [
                $required,
                'required',
                'integer',
                Rule::exists('categories', 'id')
                    ->where('is_active', true),
            ],

            'location_id' => [
                $required,
                'required',
                'integer',
                'exists:locations,id',
            ],

            'description_en' => [
                'sometimes', 'nullable', 'string', 'max:5000'
            ],

            'description_ar' => [
                'sometimes', 'nullable', 'string', 'max:5000'
            ],

            'phone' => ['sometimes', 'nullable', 'string', 'max:20'],
            'email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'address_en' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'address_ar' => ['sometimes', 'nullable', 'string', 'max:1000'],

            'latitude' => [
                'sometimes', 'nullable', 'numeric', 'between:-90,90'
            ],

            'longitude' => [
                'sometimes', 'nullable', 'numeric', 'between:-180,180'
            ],

            // These fields are controlled by the application
            'owner_id' => ['prohibited'],
            'type' => ['prohibited'],
            'status' => ['prohibited'],
            'verification_status' => ['prohibited'],
            'slug' => ['prohibited'],
            'deleted_at' => ['prohibited'],
        ];
    }
}