@echo off
rem Double-click: DEMO tren VPS (dien thoai vao duoc qua 4G). Tao lai du lieu MAU tren VPS roi mo POS + Boss.
rem Khong dung toi may chu that cua quan.
chcp 65001 >nul
title ShopFlow DEMO tren VPS
cd /d "%~dp0"
node scripts\demo-online.mjs %*
echo.
echo Nhan phim bat ky de dong cua so nay.
pause >nul
