@echo off
echo ========================================
echo Code Quality Tools Setup
echo ========================================
echo.

echo Installing root dependencies...
call npm install --save-dev @typescript-eslint/eslint-plugin@^6.10.0 @typescript-eslint/parser@^6.10.0 eslint@^8.53.0 prettier@^3.1.0
echo.

echo Installing backend dependencies...
cd backend
call npm install --save-dev @typescript-eslint/eslint-plugin@^6.10.0 @typescript-eslint/parser@^6.10.0 eslint@^8.53.0 prettier@^3.1.0
cd ..
echo.

echo Installing frontend dependencies...
cd frontend
call npm install --save-dev prettier@^3.1.0
cd ..
echo.

echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo Next steps:
echo 1. Install VSCode extensions (see CODE_QUALITY_SETUP.md)
echo 2. Reload VSCode window (Ctrl+Shift+P -> Reload Window)
echo 3. Run: npm run lint
echo 4. Run: npm run format
echo.
echo See CODE_QUALITY_SETUP.md for full documentation
echo.
pause
