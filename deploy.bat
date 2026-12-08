@echo off
echo ========================================
echo Pushing code to Google Apps Script...
echo ========================================
call clasp push
if %errorlevel% neq 0 (
    echo ERROR: clasp push failed!
    pause
    exit /b 1
)

echo.
echo ========================================
echo Updating deployment...
echo ========================================
call clasp deploy --deploymentId AKfycbyvy-su0k0gdt7HiVeZboG1ccBO7HTysmn72y5QHRcfYfC5DkEaSYj_ulD6OYYkZ_RO9w --description "Auto-deploy %date% %time%"
if %errorlevel% neq 0 (
    echo ERROR: clasp deploy failed!
    pause
    exit /b 1
)

echo.
echo ========================================
echo Deployment updated successfully!
echo ========================================
pause
