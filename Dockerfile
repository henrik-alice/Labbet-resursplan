FROM node:20-alpine
WORKDIR /app
# seed.json is optional (startdata, kept out of git)
COPY . .
ENV PORT=8080 DATA_DIR=/data
EXPOSE 8080
CMD ["node", "server.js"]
