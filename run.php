<?php

declare(strict_types=1);
if (PHP_SAPI !== 'cli') {
    exit(1);
}
chdir(__DIR__);
if (! is_file('vendor/autoload.php') || ! is_file('.env')) {
    fwrite(STDERR, "Jalankan php setup.php --demo terlebih dahulu.\n");
    exit(1);
}
passthru(escapeshellarg(PHP_BINARY).' -d upload_max_filesize=12M -d post_max_size=64M -d memory_limit=256M -S 127.0.0.1:8000 -t public dev-router.php', $status);
exit($status);
