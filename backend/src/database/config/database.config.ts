import { DataSource } from "typeorm"
import { MapMarker } from "../../entities/MapMarker"
import { AddAuthorNameToMapMarkers1749846027280 } from "../migrations/1749846027280-AddAuthorNameToMapMarkers"
import { AddSharesCountToMapMarkers1749973898264 } from "../migrations/1749973898264-AddSharesCountToMapMarkers"

export const AppDataSource = new DataSource({
    type: "postgres",
    host: "localhost",
    port: 5432,
    username: "bestuser_temp", 
    password: "55555", 
    database: "bestsite",
    synchronize: false,
    logging: true,
    entities: [MapMarker],
    migrations: [
        AddAuthorNameToMapMarkers1749846027280,
        AddSharesCountToMapMarkers1749973898264
    ],
    subscribers: [],
})