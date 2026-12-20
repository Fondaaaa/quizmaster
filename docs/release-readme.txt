Quizmaster
==========

Local quiz game hosted on the master PC for players on the LAN.

Requirements
------------
- Java 25 (JRE or JDK)
  Download Eclipse Temurin 25 JRE from: https://adoptium.net/

How to Run
----------
1. Extract this entire archive to a dedicated folder.
   (Quizmaster creates a "data" folder next to the JAR to store its database and uploaded media.)
2. Start the server by double-clicking "run.bat", or run from PowerShell / Command Prompt:

   java -jar {{JAR_NAME}}

3. On startup, the console prints the URLs to open:
   - Master UI (host PC only): http://localhost:8080/master
   - Player UI (LAN phones/browsers): http://<master-LAN-ip>:8080/play

4. Close the console window or press Ctrl+C to stop the server.

Tips & Troubleshooting
----------------------
- Players on the same Wi-Fi/LAN cannot connect:
  Allow Java through Windows Firewall on private networks for port 8080.
- Port 8080 is already in use:
  Start with a different port, e.g.:
  run.bat --server.port=8081
  (or: java -jar {{JAR_NAME}} --server.port=8081)
- Master UI is restricted to the host PC (localhost / 127.0.0.1) by design.
