# NotificationCenter CRUD API Documentation

## Overview
This document describes the CRUD API endpoints for the NotificationCenter feature. All routes are added to the existing PushNotificationsDevicesRoutes and require JWT authentication (except where noted).

## Base URL
All endpoints are prefixed with your base API path for PushNotificationsDevicesRoutes.

---

## API Endpoints

### 1. Create Notification
**POST** `/notifications`

Creates a new notification in the NotificationCenter.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "title": "Important Announcement",
  "message": "Classes will resume from Monday",
  "dateTimeIST": "2026-02-14T10:30:00",
  "sessionYear": "2024-25",  // Optional, defaults to "CW_TEAM"
  "course": "neet",          // Optional, defaults to "CW_TEAM"
  "batch": "morning"         // Optional, defaults to "CW_TEAM"
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "Notification created successfully",
  "data": {
    "_id": "65f1234567890abcdef12345",
    "title": "Important Announcement",
    "message": "Classes will resume from Monday",
    "dateTimeIST": "2026-02-14T10:30:00",
    "sessionYear": "2024-25",
    "course": "neet",
    "batch": "morning",
    "expireAt": "2026-02-21T10:30:00.000Z",
    "createdAt": "2026-02-14T05:26:20.000Z",
    "updatedAt": "2026-02-14T05:26:20.000Z"
  }
}
```

---

### 2. Get All Notifications
**GET** `/notifications`

Retrieves all notifications with optional filtering and pagination.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `sessionYear` (optional): Filter by session year
- `course` (optional): Filter by course
- `batch` (optional): Filter by batch
- `page` (optional, default: 1): Page number
- `limit` (optional, default: 10): Items per page
- `sortBy` (optional, default: "createdAt"): Field to sort by
- `sortOrder` (optional, default: "desc"): Sort order (asc/desc)

**Example:**
```
GET /notifications?sessionYear=2024-25&course=neet&page=1&limit=20&sortBy=createdAt&sortOrder=desc
```

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "65f1234567890abcdef12345",
      "title": "Important Announcement",
      "message": "Classes will resume from Monday",
      "dateTimeIST": "2026-02-14T10:30:00",
      "sessionYear": "2024-25",
      "course": "neet",
      "batch": "morning",
      "expireAt": "2026-02-21T10:30:00.000Z",
      "createdAt": "2026-02-14T05:26:20.000Z",
      "updatedAt": "2026-02-14T05:26:20.000Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalNotifications": 48,
    "notificationsPerPage": 10
  }
}
```

---

### 3. Get Notification by ID
**GET** `/notifications/:id`

Retrieves a single notification by its ID.

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "_id": "65f1234567890abcdef12345",
    "title": "Important Announcement",
    "message": "Classes will resume from Monday",
    "dateTimeIST": "2026-02-14T10:30:00",
    "sessionYear": "2024-25",
    "course": "neet",
    "batch": "morning",
    "expireAt": "2026-02-21T10:30:00.000Z",
    "createdAt": "2026-02-14T05:26:20.000Z",
    "updatedAt": "2026-02-14T05:26:20.000Z"
  }
}
```

**Response (404):**
```json
{
  "success": false,
  "message": "Notification not found"
}
```

---

### 4. Get Notifications by Filter
**GET** `/notifications/filter/:sessionYear/:course/:batch`

Retrieves notifications filtered by session year, course, and batch.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `page` (optional, default: 1): Page number
- `limit` (optional, default: 10): Items per page

**Example:**
```
GET /notifications/filter/2024-25/neet/morning?page=1&limit=20
```

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "65f1234567890abcdef12345",
      "title": "Important Announcement",
      "message": "Classes will resume from Monday",
      "dateTimeIST": "2026-02-14T10:30:00",
      "sessionYear": "2024-25",
      "course": "neet",
      "batch": "morning",
      "expireAt": "2026-02-21T10:30:00.000Z",
      "createdAt": "2026-02-14T05:26:20.000Z",
      "updatedAt": "2026-02-14T05:26:20.000Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 2,
    "totalNotifications": 15,
    "notificationsPerPage": 10
  },
  "filter": {
    "sessionYear": "2024-25",
    "course": "neet",
    "batch": "morning"
  }
}
```

---

### 5. Update Notification
**PUT** `/notifications/:id`

Updates an existing notification by ID.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body (all fields optional):**
```json
{
  "title": "Updated Announcement",
  "message": "Classes will resume from Tuesday",
  "dateTimeIST": "2026-02-15T10:30:00",
  "sessionYear": "2024-25",
  "course": "neet",
  "batch": "evening"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Notification updated successfully",
  "data": {
    "_id": "65f1234567890abcdef12345",
    "title": "Updated Announcement",
    "message": "Classes will resume from Tuesday",
    "dateTimeIST": "2026-02-15T10:30:00",
    "sessionYear": "2024-25",
    "course": "neet",
    "batch": "evening",
    "expireAt": "2026-02-21T10:30:00.000Z",
    "createdAt": "2026-02-14T05:26:20.000Z",
    "updatedAt": "2026-02-14T05:30:15.000Z"
  }
}
```

**Response (404):**
```json
{
  "success": false,
  "message": "Notification not found"
}
```

---

### 6. Delete Notification
**DELETE** `/notifications/:id`

Deletes a single notification by ID.

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "message": "Notification deleted successfully",
  "data": {
    "_id": "65f1234567890abcdef12345",
    "title": "Important Announcement",
    "message": "Classes will resume from Monday",
    "dateTimeIST": "2026-02-14T10:30:00",
    "sessionYear": "2024-25",
    "course": "neet",
    "batch": "morning",
    "expireAt": "2026-02-21T10:30:00.000Z",
    "createdAt": "2026-02-14T05:26:20.000Z",
    "updatedAt": "2026-02-14T05:26:20.000Z"
  }
}
```

**Response (404):**
```json
{
  "success": false,
  "message": "Notification not found"
}
```

---

### 7. Bulk Delete Notifications
**POST** `/notifications/bulk-delete`

Deletes multiple notifications either by IDs or by filter criteria.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body (Option 1 - Delete by IDs):**
```json
{
  "ids": [
    "65f1234567890abcdef12345",
    "65f1234567890abcdef12346",
    "65f1234567890abcdef12347"
  ]
}
```

**Request Body (Option 2 - Delete by Filter):**
```json
{
  "sessionYear": "2023-24",
  "course": "neet",
  "batch": "morning"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Deleted 3 notification(s) successfully",
  "deletedCount": 3
}
```

**Response (400):**
```json
{
  "success": false,
  "message": "At least one filter criteria (sessionYear, course, batch, or ids) is required"
}
```

---

## Error Responses

All endpoints may return the following error responses:

### 400 Bad Request
```json
{
  "success": false,
  "message": "Validation error message"
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "message": "Authentication required"
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "Notification not found"
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "message": "Failed to perform operation",
  "error": "Detailed error message"
}
```

---

## Model Schema

The NotificationCenter model has the following schema:

```javascript
{
  dateTimeIST: String (required),
  title: String (required),
  message: String (required),
  sessionYear: String (default: "CW_TEAM", lowercase, trimmed),
  course: String (default: "CW_TEAM", lowercase, trimmed),
  batch: String (default: "CW_TEAM", lowercase, trimmed),
  expireAt: Date (default: 7 days from creation, auto-expires),
  createdAt: Date (auto-generated),
  updatedAt: Date (auto-generated)
}
```

---

## Notes

1. All routes require JWT authentication via the `verifyToken` middleware
2. The `expireAt` field is automatically set to 7 days from creation and uses MongoDB TTL index for auto-deletion
3. String fields like `sessionYear`, `course`, and `batch` are automatically converted to lowercase
4. Pagination is available on list endpoints with default values of page=1 and limit=10
5. The routes are integrated into the existing PushNotificationsDevicesRoutes file
