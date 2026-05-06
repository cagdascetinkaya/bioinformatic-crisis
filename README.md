# 🧬 Bioinformatic Crisis Room

A real-time, multiplayer educational web game built with Node.js and Socket.io. It teaches students basic bioinformatics (DNA sequencing) and binary encoding through a thrilling sci-fi themed crisis scenario.

## 🚀 Features

* **Real-Time Multiplayer:** Instant synchronization between the Mission Control (Admin) and Agents (Students) using `Socket.io`.
* **Immersive Sci-Fi UI:** Matrix-style falling DNA canvas background, Klingon fonts, and glowing neon elements.
* **Procedural Audio:** Dynamic laser, error buzzers, and ambient spaceship hums generated entirely via the **Web Audio API** (no external sound files required for effects!).
* **Role-Based Gameplay:**
  * **Mission Control (Admin):** Assigns secret words, chooses the game mode, and monitors the global board.
  * **Agents (Students):** Decode binary and color-coded DNA sequences to prevent the crisis.
* **Game Modes & Stages:** Choose between Collaborative (divide and conquer) or Individual modes across 3 different difficulty stages.
* **Hidden Easter Egg:** A secret translation tool hidden behind a specific question for players who struggle with the Klingon interface.

## 🛠️ Tech Stack

* **Backend:** Node.js, Express.js, Socket.io
* **Frontend:** HTML5, CSS3, Vanilla JavaScript, Canvas API, Web Audio API

## ⚙️ Installation & Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/cagdascetinkaya/bioinformatic-crisis.git
   cd bioinformatic-crisis
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the server:**
   ```bash
   node server.js
   ```

4. **Access the game:**
   * Open your browser and navigate to `http://localhost:3000`.
   * **Admin Password:** `hayfan777` *(You can change this in `server.js`)*.

## 🎮 How to Play

### As Mission Control (Teacher/Admin)
1. Click on **Yönetici Girişi** (Admin Login) and enter the password.
2. Select the game mode:
   * **Collaborative:** Distributes the letters of the secret word among active agents.
   * **Individual:** Every agent must solve the entire word by themselves.
3. Enter a **Secret Word** (e.g., `SCIENCE`).
4. Select the difficulty stage (Stage 1 to 3).
5. Click **Sekans Cihazını Başlat** (Start Sequence Device) to deploy the mission to all connected agents.
6. Watch the Global Board update in real-time as students solve the sequences!

### As an Agent (Student)
1. Click on **Ajan Girişi** (Agent Login) and enter your name.
2. Wait for Mission Control to assign a task.
3. Once the sequence arrives, decode the given color dots (which represent DNA bases: A, C, G, T) into binary code, and find the corresponding letter.
4. Submit your answer to the Global Board to help save the world!

## 📸 Screenshots

*(Note: Add your screenshots to the repo and update the links below for a better presentation)*

| Login Screen | Active Mission (Agent View) | Mission Control (Admin View) |
| :---: | :---: | :---: |
| !Login | !Agent | !Admin |

## 🧠 How the Algorithm Works

The game uses a custom bioinformatics algorithm to encode words:
1. Each character is converted to its 8-bit binary representation (ASCII).
2. The 8-bit string is split into 2-bit chunks.
3. Each 2-bit chunk is mapped to a DNA base (`00`=A, `01`=C, `10`=G, `11`=T).
4. Each DNA base is mapped to a specific color (A=Blue, C=Green, G=Yellow, T=Red) to be displayed on the agent's screen.

## 📝 License

This project is licensed under the MIT License. Feel free to use, modify, and distribute it for educational purposes.