@if($errors->any())
    <div class="fit-alert fit-alert-error" role="alert">
        <strong>Periksa kembali isian Anda</strong>
        <ul>@foreach($errors->all() as $message)<li>{{ $message }}</li>@endforeach</ul>
    </div>
@endif
@foreach(['status','success','error'] as $key)
    @if(is_string(session($key)))
        <div class="fit-alert {{ $key === 'error' ? 'fit-alert-error' : '' }}" role="status">{{ session($key) }}</div>
    @endif
@endforeach
