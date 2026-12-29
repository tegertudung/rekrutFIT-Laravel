<?php

declare(strict_types=1);
// Instalasi lokal. Tidak menjalankan migrate:fresh, menghapus data atau mengganti kunci yang sudah ada.
if (PHP_SAPI !== 'cli') {
    exit(1);
}
chdir(__DIR__);
if (PHP_VERSION_ID < 80300) {
    fwrite(STDERR, "Gunakan PHP 8.3 atau lebih baru.\n");
    exit(1);
}
foreach (['pdo_sqlite', 'fileinfo', 'mbstring', 'openssl', 'xml', 'ctype', 'zip', 'dom', 'curl'] as $ext) {
    if (! extension_loaded($ext)) {
        fwrite(STDERR, "Aktifkan ekstensi PHP $ext di php.ini.\n");
        exit(1);
    }
}
if (! is_file('vendor/autoload.php')) {
    fwrite(STDERR, "Jalankan composer install terlebih dahulu.\n");
    exit(1);
}
if (! is_file('.env') && ! copy('.env.example', '.env')) {
    exit(1);
}
if (! is_file('database/database.sqlite') && ! touch('database/database.sqlite')) {
    exit(1);
}
function runArtisan(string $command): void
{
    passthru(escapeshellarg(PHP_BINARY).' artisan '.$command, $result);
    if ($result !== 0) {
        exit($result);
    }
}
$settings = file_get_contents('.env');
if (! preg_match('/^APP_ENV=local\s*$/m', $settings) || ! preg_match('/^DB_CONNECTION=sqlite\s*$/m', $settings)) {
    fwrite(STDERR, "setup.php hanya untuk .env lokal dengan SQLite. Untuk server lain ikuti README.md.\n");
    exit(1);
}
if (preg_match('/^APP_KEY=[ \t]*$/m', str_replace("\r", '', $settings))) {
    runArtisan('key:generate --no-interaction');
}
runArtisan('migrate --no-interaction');
if (in_array('--demo', $argv, true)) {
    runArtisan('fit:demo');
}
echo "Siap. Jalankan php run.php dan buka http://127.0.0.1:8000\n";
