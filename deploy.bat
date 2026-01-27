@echo off
REM Cloud Foundry Deployment Script for Windows
REM Usage: deploy.bat [environment]

setlocal enabledelayedexpansion

set ENVIRONMENT=%1
if "%ENVIRONMENT%"=="" set ENVIRONMENT=production
set APP_NAME=cc-soap-proxy
set MANIFEST=manifest.yaml

echo =========================================
echo Deploying %APP_NAME% to Cloud Foundry
echo Environment: %ENVIRONMENT%
echo =========================================
echo.

REM Check if CF CLI is installed
where cf >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Error: CF CLI is not installed. Please install it first.
    exit /b 1
)

REM Check if logged in to CF
cf target >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Error: Not logged in to Cloud Foundry. Please run 'cf login' first.
    exit /b 1
)

echo.
echo Current CF target:
cf target

echo.
set /p CONTINUE="Continue with deployment? (y/n) "
if /i not "%CONTINUE%"=="y" (
    echo Deployment cancelled.
    exit /b 1
)

REM Check if services exist
echo.
echo Checking service instances...
cf service destination-cc >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Warning: Service 'destination-cc' not found. Creating...
    cf create-service destination lite destination-cc
)

cf service connectivity-cc >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Warning: Service 'connectivity-cc' not found. Creating...
    cf create-service connectivity lite connectivity-cc
)

REM Deploy application
echo.
echo Deploying application...
cf push -f %MANIFEST%

REM Check deployment status
echo.
echo Checking deployment status...
cf app %APP_NAME%

echo.
echo =========================================
echo Deployment completed!
echo =========================================
echo.
echo App URL:
cf app %APP_NAME% | findstr "routes:"

echo.
echo View logs:
echo   cf logs %APP_NAME% --recent
echo.
echo View real-time logs:
echo   cf logs %APP_NAME%
echo.

endlocal
