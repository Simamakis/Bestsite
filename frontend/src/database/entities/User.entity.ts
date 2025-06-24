import "reflect-metadata";
import { 
    Entity, 
    PrimaryGeneratedColumn, 
    Column, 
    OneToMany 
} from "typeorm";
import { UserRole } from "../types/enums/UserRole";
import { Marker } from "./Marker.entity";

@Entity('users')
export class User {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column()
    email!: string;

    @Column()
    username!: string;

    @Column()
    password_hash!: string;

    @Column({
        type: "enum",
        enum: UserRole,
        default: UserRole.REGISTERED
    })
    role!: UserRole;

    @Column({
        type: "timestamp",
        default: () => "CURRENT_TIMESTAMP"
    })
    created_at!: Date;

    @Column({
        type: "timestamp",
        default: () => "CURRENT_TIMESTAMP",
        onUpdate: "CURRENT_TIMESTAMP"
    })
    updated_at!: Date;

    @OneToMany(() => Marker, marker => marker.creator)
    markers!: Marker[];
}