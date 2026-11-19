import 'reflect-metadata';
import { config } from 'dotenv';
import { DataSource } from 'typeorm';

config();

const dbUrl = new URL(process.env.DATABASE_URL as string);
const isLocal = dbUrl.hostname === 'localhost' || dbUrl.hostname === '127.0.0.1';

/**
 * DataSource usado SOMENTE pela CLI do TypeORM (migrations).
 * A aplicação continua configurando o TypeORM no AppModule.
 * synchronize é SEMPRE false aqui — schema evolui por migrations.
 */
export default new DataSource({
  type: 'postgres',
  host: dbUrl.hostname,
  port: parseInt(dbUrl.port || '5432'),
  username: decodeURIComponent(dbUrl.username),
  password: decodeURIComponent(dbUrl.password),
  database: dbUrl.pathname.replace('/', ''),
  ssl: isLocal ? false : { rejectUnauthorized: false },
  entities: [__dirname + '/**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
  synchronize: false,
});
