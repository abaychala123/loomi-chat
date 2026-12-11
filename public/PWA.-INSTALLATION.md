

# LOOMII CHAT - Installation Guide

## 1. Requirements

- Node.js installed
- PostgreSQL installed
- Modern web browser
- HTTPS connection for phone installation

## 2. Install dependencies

Open the project terminal:

```bash
npm install
```

## 3. Configure the database

Create a PostgreSQL database named:

```sql
CREATE DATABASE loomii_chat;
```

Run the SQL file:

```text
database/schema.sql
```

## 4. Configure environment variables

Create a `.env` file in the main project folder.

Configure your database connection and authentication settings.

## 5. Start the application

Run:

```bash
npm start
```

Open:

http://localhost:3000

## 6. Install on Android

1. Deploy LOOMII CHAT to a website with HTTPS.
2. Open the website using Chrome.
3. Open the browser menu.
4. Select Install app or Add to Home Screen.
5. Confirm installation.

## 7. Install on iPhone

1. Open LOOMII CHAT using Safari.
2. Tap the Share button.
3. Select Add to Home Screen.
4. Tap Add.

## 8. Install on Desktop

1. Open LOOMII CHAT using Chrome or Edge.
2. Look for the install icon in the address bar.
3. Click Install.

## 9. Important Notes

- HTTPS is required for installation on deployed websites.
- Localhost can be used for development.
- The PWA does not automatically publish the app to Google Play.
- Offline mode only supports cached application resources.
- Messages and other private data are not cached by the service worker.
