# Newly 💜
### Your pregnancy and parenthood companion, from pregnancy to the early days with your baby.

Newly is an independently developed digital pregnancy and early-parenthood platform created to support women and families through one of life's biggest journeys.

From pregnancy tracking and birth preparation to newborn care, wellbeing and AI-powered conversational support, Newly brings useful information and interactive tools together in one accessible platform.

**Live Application:** https://cindy3885.github.io/Newly/

---

## 🌸 What Is Newly?

Newly is a web-based pregnancy and parenthood companion designed to help users navigate pregnancy, prepare for childbirth and access information during the early stages of caring for a baby.

The platform combines pregnancy resources, personal tracking tools, educational content, planning features and an AI-powered Virtual Doula called **Vicky**.

Newly aims to make the journey into parenthood more informed, organised and supported.

---

## 📸 Application Screenshots

The following screenshots showcase the Newly application and its interface.

### Screenshot 1 
![Newly Application Screenshot](N0.png)

![Newly Application Screenshot 1](N1.png)

### Screenshot 2
![Newly Application Screenshot 2](N2.png)

### Screenshot 3
![Newly Application Screenshot 3](N2_2.png)

### Screenshot 4
![Newly Application Screenshot 4](N2_3.png)

### Screenshot 5
![Newly Application Screenshot 5](N3.png)

### Screenshot 6
![Newly Application Screenshot 6](N4.png)

---

## ✨ Features and Capabilities

### 🤰 Pregnancy Journey
- Pregnancy-focused dashboard.
- Week-by-week pregnancy information.
- Pregnancy stage and trimester awareness.
- Pregnancy progress tracking.
- Information about common pregnancy symptoms and body changes.
- Nutrition and general pregnancy wellbeing guidance.
- Appointment planning and tracking.
- Birth preparation resources.

### 👶 Labour and Birth Preparation
- Labour and childbirth information.
- Preparation for delivery.
- Guidance on what to expect during labour.
- Birth preparation resources.
- Information for partners and support people.

### 🍼 Newborn and Early Parenthood
- Newborn-related information and guidance.
- Baby age and early development context.
- Newborn care resources.
- Support for navigating the transition into parenthood.

### 💬 Vicky – AI Virtual Doula

Newly includes **Vicky**, an AI-powered conversational information assistant designed to provide accessible pregnancy and early-parenthood information.

Vicky can:
- Answer general pregnancy and parenting questions.
- Provide conversational guidance based on pregnancy stage or baby's age.
- Use relevant information from Newly's built-in content library to help ground responses.
- Maintain conversational context during a chat.
- Recognise certain urgent symptom-related concerns through the application's safety logic.
- Direct users towards appropriate professional or emergency assistance when necessary.
- Fall back to Newly's built-in information library when the AI service is unavailable.

**AI Technology:** Vicky connects to the Groq API through a dedicated Cloudflare Worker. The Groq API key is stored as a server-side secret and is not exposed in the public frontend code.

### 🔐 Accounts and Authentication
- Firebase Authentication.
- Email and password registration.
- User sign-in.
- Firebase-backed application infrastructure.
- Cloud Firestore database integration.

### 📱 Responsive Design
- Desktop, tablet and mobile-friendly layouts.
- Responsive navigation.
- Touch-friendly controls.
- Flexible content layouts.
- Designed for different screen sizes and devices.

### 📧 Registration Notifications
Newly uses EmailJS for automated registration notification emails when new users register.

---

## 🧠 Technology Stack

Newly is built using lightweight web technologies and managed cloud services.

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and responsive layouts |
| JavaScript (ES Modules) | Application logic and interactions |
| Firebase Authentication | User registration and authentication |
| Firebase Firestore | Cloud database |
| Firebase SDK | Frontend Firebase integration |
| Groq API | AI-powered conversational responses |
| Cloudflare Workers | Server-side AI gateway |
| EmailJS | Registration notification emails |
| GitHub | Source control and project repository |
| GitHub Pages | Frontend hosting |

---

## 🏗️ Technical Architecture

Newly uses a frontend application connected to managed cloud services.

### Frontend

The application is built with HTML, CSS and modular JavaScript.

The frontend handles:
- User interface and navigation.
- Pregnancy and parenthood information.
- User interactions and application state.
- Authentication flows.
- Communication with Firebase.
- Communication with the Virtual Doula service.

### Authentication and Database

Firebase provides the authentication and database infrastructure.

- Firebase Authentication manages user accounts.
- Cloud Firestore provides cloud data storage.
- Firestore security rules control database access.

### Virtual Doula Infrastructure

Vicky's AI connection uses a dedicated Cloudflare Worker.

The request flow:

1. The user submits a question through Newly.
2. The frontend obtains the authenticated Firebase user token.
3. The request is sent to the Cloudflare Worker.
4. The Worker verifies the Firebase authentication token.
5. The Worker forwards the request to the Groq API.
6. Groq generates a response using Vicky's instructions and relevant context.
7. The response is returned to Newly and displayed in the conversation.

The Groq API key is maintained as a Cloudflare Worker secret rather than exposed in the frontend.

### Hosting and Services

- Frontend: GitHub Pages.
- AI gateway: Cloudflare Workers.
- Authentication and database: Firebase.
- Email notifications: EmailJS.
- AI inference: Groq.

---

## 🛡️ Safety and Responsible AI

Newly is intended to provide information and support, not replace professional healthcare.

Vicky is an AI information assistant and is not a qualified doctor, midwife, nurse, psychologist or medical professional.

The platform incorporates safety instructions intended to:

- Avoid providing medical diagnoses.
- Avoid prescribing medication or recommending medication changes.
- Encourage professional medical guidance for personal health concerns.
- Escalate potentially urgent situations.
- Encourage immediate medical assistance when emergency symptoms are described.

AI responses can be inaccurate or incomplete. Users should always verify important medical information with a qualified healthcare professional.

**Newly must never be used as a substitute for antenatal care, professional medical advice or emergency services.**

---

## 🌍 Project Vision

The goal behind Newly is to create an accessible digital companion that brings pregnancy information, preparation tools and early-parenthood support together in one platform.

Rather than navigating disconnected resources, users can access multiple aspects of their journey in one place.

Newly is built around three central ideas:

- **Understand:** Make pregnancy and parenthood information easier to access.
- **Prepare:** Help users organise appointments, learn about birth and prepare for their baby's arrival.
- **Navigate:** Provide practical information and conversational support throughout the journey.

---

## 🚀 Live Application

**Newly:** https://cindy3885.github.io/Newly/

---

## 👩‍💻 Developer

**Created and independently developed by Cindy Swigelaar.**

Newly is part of an independent software development portfolio focused on building practical, accessible and technology-driven digital solutions.

**Developer Portfolio:** https://sites.google.com/view/cindy-swigelaar/

---

## 🔧 Project Status

Newly has a deployed web application with Firebase authentication, database integration, registration notifications and a connected AI Virtual Doula.

Features and integrations may continue to evolve as the platform is improved and tested.

---

## 📄 Copyright and Ownership

**Copyright © 2026 Cindy Swigelaar. All rights reserved.**

Newly, including its original branding, application design, written content, source code and original platform components, is an independently developed project by Cindy Swigelaar.

Unless explicitly stated otherwise, no permission is granted to reproduce, redistribute, commercially exploit or create derivative works from the original project materials without prior written permission.

Third-party technologies and services remain the property of their respective owners and are subject to their own terms and licences.

---

*Newly – Supporting the journey into parenthood, one step at a time.* 💜

