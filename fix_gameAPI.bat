@echo off
echo 正在修复gameAPI.js...
echo. >> gameAPI.js
echo module.exports = { >> gameAPI.js
echo   getGameToken, >> gameAPI.js
echo   createGameUser, >> gameAPI.js
echo   getGameBalance, >> gameAPI.js
echo   depositToGame, >> gameAPI.js
echo   withdrawFromGame, >> gameAPI.js
echo   generateGameUrl, >> gameAPI.js
echo   launchGame, >> gameAPI.js
echo   getGameList >> gameAPI.js
echo }; >> gameAPI.js
echo 修复完成！