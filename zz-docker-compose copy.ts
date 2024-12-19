version: '3.8'

services:
  db:
    container_name: luna_db
    image: mongo:latest
    ports:
      - 27017:27017 
    restart: always
    volumes:
      - mongo_db:/data/db

  server:
    container_name: luna_server
    build: .
    ports: 
      - 8022:8022 # will run locally on port 8001 and in the container on port 8022
    env_file:
      - .env
    depends_on:
      - db
    restart: always
    volumes:
      - .:/usr/src/app
      - /usr/src/app/node_modules/bcrypt/
volumes:
  mongo_db: {}
