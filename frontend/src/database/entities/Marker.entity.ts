import { 
    Entity, 
    PrimaryGeneratedColumn, 
    Column, 
    ManyToOne, 
    JoinColumn 
} from "typeorm";
import { User } from "./User.entity";

export enum MarkerCategory {
    ATTRACTION = 'attraction',
    RESTAURANT = 'restaurant',
    HOTEL = 'hotel',
    NATURE = 'nature',
    CULTURE = 'culture'
}

export enum MarkerVisibility {
    PUBLIC = 'public',
    PRIVATE = 'private',
    FRIENDS = 'friends'
}

@Entity('map_markers')
export class Marker {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column()
    title!: string;

    @Column('decimal', { precision: 10, scale: 8 })
    latitude!: number;

    @Column('decimal', { precision: 11, scale: 8 })
    longitude!: number;

    @Column({ 
        type: 'enum',
        enum: MarkerCategory,
        default: MarkerCategory.ATTRACTION
    })
    category!: MarkerCategory;

    @Column({ 
        type: 'enum',
        enum: MarkerVisibility,
        default: MarkerVisibility.PUBLIC
    })
    visibility!: MarkerVisibility;

    @Column({ default: true })
    is_active!: boolean;

    @Column({ name: 'creator_id' })
    creatorId!: string;

    @ManyToOne(() => User, user => user.markers)
    @JoinColumn({ name: 'creator_id' })
    creator!: User;

    @Column('decimal', { precision: 3, scale: 2, default: 0 })
    rating!: number;

    @Column({ default: 0 })
    rating_count!: number;
}