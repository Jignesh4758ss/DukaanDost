# DukaanDost

Speak. Manage. Grow.

DukaanDost is a voice-first business assistant designed
to help small Indian businesses manage everyday operations.

## Features

- Voice-based sales entry
- Hindi, English, Odia and Bengali language selection
- Manual transaction entry
- Transaction confirmation
- Daily sales dashboard
- Inventory management
- Low-stock alerts
- Daily business summary

## Requirements

- Docker
- Docker Compose

## Run the application

Clone the repository:

git clone https://github.com/Jignesh4758ss/DukaanDost

cd dukaandost

Start:

docker compose up --build

Open:

http://localhost:3000

## Notes

Voice recognition depends on browser support and microphone permissions.

The first version stores transactions and inventory in browser
localStorage. Data is local to the browser and device.