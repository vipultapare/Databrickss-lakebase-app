import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ schema: 'planora', name: 'job_titles' })
export class JobTitleEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text', unique: true })
  name: string;
}
