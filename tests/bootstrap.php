<?php

declare(strict_types=1);
require dirname(__DIR__).'/vendor/autoload.php';

// A fresh key for disposable encrypted fixtures, including when no .env exists.
$_SERVER['APP_KEY'] = $_ENV['APP_KEY'] = 'base64:'.base64_encode(random_bytes(32));
