#!/bin/bash

# Backup and Restore Script for TAWAKKUL Bot

set -e

BACKUP_DIR="./bot/backups"
DATA_FILE="./bot/data.json"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "═══════════════════════════════════════════════════════════"
echo "TAWAKKUL Bot - Backup Manager"
echo "═══════════════════════════════════════════════════════════"

# Check if backup directory exists
if [ ! -d "$BACKUP_DIR" ]; then
    echo -e "${YELLOW}⚠️  Backup directory not found: $BACKUP_DIR${NC}"
    exit 1
fi

# Show available backups
echo -e "\n${GREEN}📦 Available backups:${NC}\n"
if [ "$(ls -A $BACKUP_DIR)" ]; then
    ls -lht "$BACKUP_DIR" | tail -n +2 | nl
    
    echo -e "\n${YELLOW}Enter backup number to restore (or 'q' to quit):${NC}"
    read -p "> " choice
    
    if [ "$choice" = "q" ]; then
        echo "Cancelled."
        exit 0
    fi
    
    if ! [[ "$choice" =~ ^[0-9]+$ ]]; then
        echo -e "${RED}❌ Invalid choice${NC}"
        exit 1
    fi
    
    # Get the file
    backup_file=$(ls -t "$BACKUP_DIR" | sed -n "${choice}p")
    
    if [ -z "$backup_file" ]; then
        echo -e "${RED}❌ Backup not found${NC}"
        exit 1
    fi
    
    backup_path="$BACKUP_DIR/$backup_file"
    
    # Create restore backup of current data
    if [ -f "$DATA_FILE" ]; then
        restore_backup="$BACKUP_DIR/data-restore-$(date +%Y%m%d-%H%M%S).json"
        cp "$DATA_FILE" "$restore_backup"
        echo -e "${GREEN}✅ Current data backed up to: $restore_backup${NC}"
    fi
    
    # Restore the backup
    cp "$backup_path" "$DATA_FILE"
    echo -e "${GREEN}✅ Data restored from: $backup_file${NC}"
    echo -e "${YELLOW}ℹ️  Restart the bot for changes to take effect${NC}"
    
else
    echo -e "${RED}❌ No backups found${NC}"
    exit 1
fi

echo ""
echo "═══════════════════════════════════════════════════════════"
