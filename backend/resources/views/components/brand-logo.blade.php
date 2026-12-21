@props([
    'variant' => 'dark',
])

@php
    $logoFile = $variant === 'light'
        ? 'logo-horizontal.png'
        : 'logo-original.png';
@endphp

<div {{ $attributes->class([
    'brand-logo',
    'brand-logo-' . $variant,
]) }}>

    <img
        src="{{ asset('images/brand/' . $logoFile) }}"
        alt="Ylla-Tasha — Places, People, Experiences"
        class="brand-logo-image"
        width="300"
    >

</div>