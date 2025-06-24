import "reflect-metadata";
import { DataSource } from "typeorm";
import { User } from "../entities/User.entity";
import { Marker } from "../entities/Marker.entity";

export const AppDataSource = new DataSource({
    type: "postgres",
    host: process.env.POSTGRES_HOST || "localhost",
    port: parseInt(process.env.POSTGRES_PORT || "5432"),
    username: process.env.POSTGRES_USER || "postgres",
    password: process.env.POSTGRES_PASSWORD || "77777",
    database: process.env.POSTGRES_DB || "bestsite",
    synchronize: false,
    logging: true,
    entities: [User, Marker],
    migrations: ["src/database/migrations/**/*.ts"],
    ssl: false
});