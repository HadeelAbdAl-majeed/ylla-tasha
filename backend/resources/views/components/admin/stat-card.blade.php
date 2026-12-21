@props([
    'label',
    'id',
    'icon',
    'color' => 'green',
    'description' => null,
])

<div class="dashboard-stat-card stat-card-{{ $color }}">

    <div class="stat-card-icon">
        <i data-lucide="{{ $icon }}"></i>
    </div>

    <div class="stat-card-content">

        <span class="stat-card-label">
            {{ $label }}
        </span>

        <h2 id="{{ $id }}">&mdash;</h2>

        @if ($description)
            <p>{{ $description }}</p>
        @endif

    </div>

</div>