@echo off
setlocal
cd /d "%~dp0"
where php >nul 2>&1
if errorlevel 1 (
    echo PHP belum terdeteksi. Periksa PHP 8.3 atau 8.4 di PATH sesuai README.md.
    pause
    exit /b 1
)
if not exist ".env" (
    echo Menyiapkan aplikasi lokal dengan data uji...
    php setup.php --demo
    if errorlevel 1 (
        pause
        exit /b 1
    )
    echo Catat kata sandi akun uji di atas sebelum melanjutkan.
    pause
) else (
    php setup.php
    if errorlevel 1 (
        pause
        exit /b 1
    )
)
echo Buka http://127.0.0.1:8000 di browser. Tekan Ctrl+C untuk berhenti.
php run.php
pause
