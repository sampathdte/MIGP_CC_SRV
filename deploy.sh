#!/bin/bash

# Cloud Foundry Deployment Script
# Usage: ./deploy.sh [environment]

set -e

ENVIRONMENT=${1:-production}
APP_NAME="cc-soap-proxy"
MANIFEST="manifest.yaml"

echo "========================================="
echo "Deploying $APP_NAME to Cloud Foundry"
echo "Environment: $ENVIRONMENT"
echo "========================================="

# Check if CF CLI is installed
if ! command -v cf &> /dev/null; then
    echo "Error: CF CLI is not installed. Please install it first."
    exit 1
fi

# Check if logged in to CF
if ! cf target &> /dev/null; then
    echo "Error: Not logged in to Cloud Foundry. Please run 'cf login' first."
    exit 1
fi

echo ""
echo "Current CF target:"
cf target

echo ""
read -p "Continue with deployment? (y/n) " -n 1 -r
echo ""
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Deployment cancelled."
    exit 1
fi

# Check if services exist
echo ""
echo "Checking service instances..."
if ! cf service destination-cc &> /dev/null; then
    echo "Warning: Service 'destination-cc' not found. Creating..."
    cf create-service destination lite destination-cc || echo "Service creation failed or already exists"
fi

if ! cf service connectivity-cc &> /dev/null; then
    echo "Warning: Service 'connectivity-cc' not found. Creating..."
    cf create-service connectivity lite connectivity-cc || echo "Service creation failed or already exists"
fi

# Deploy application
echo ""
echo "Deploying application..."
cf push -f $MANIFEST

# Check deployment status
echo ""
echo "Checking deployment status..."
cf app $APP_NAME

echo ""
echo "========================================="
echo "Deployment completed!"
echo "========================================="
echo ""
echo "App URL:"
cf app $APP_NAME | grep "routes:"

echo ""
echo "View logs:"
echo "  cf logs $APP_NAME --recent"
echo ""
echo "View real-time logs:"
echo "  cf logs $APP_NAME"
echo ""
