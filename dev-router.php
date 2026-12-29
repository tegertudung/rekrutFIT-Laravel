<?php

// Router for PHP's local development server only. Never expose the project root.
declare(strict_types=1);

if (PHP_SAPI !== 'cli-server') {
    exit(1);
}
$public = __DIR__.'/public';
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/');
if (! str_contains($path, "\0")) {
    $file = realpath($public.$path);
    if ($file && str_starts_with($file, realpath($public).DIRECTORY_SEPARATOR) && is_file($file) &&
        ! str_ends_with(strtolower($file), '.php') && ! str_starts_with(basename($file), '.')) {
        return false;
    }
}
require $public.'/index.php';
