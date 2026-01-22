
import { DatabaseType, DatabaseSchema } from './types';

export const SAMPLE_SCHEMAS: DatabaseSchema[] = [
  {
    id: 'ecommerce-sql',
    name: 'E-commerce (PostgreSQL)',
    dialect: DatabaseType.POSTGRESQL,
    items: [
      {
        name: 'users',
        fields: [
          { name: 'id', type: 'UUID', isPrimary: true },
          { name: 'email', type: 'VARCHAR(255)' },
          { name: 'full_name', type: 'VARCHAR(100)' },
          { name: 'created_at', type: 'TIMESTAMP' }
        ]
      },
      {
        name: 'orders',
        fields: [
          { name: 'id', type: 'UUID', isPrimary: true },
          { name: 'user_id', type: 'UUID' },
          { name: 'total_amount', type: 'DECIMAL(10,2)' },
          { name: 'status', type: 'VARCHAR(20)' }
        ]
      }
    ]
  },
  {
    id: 'blog-nosql',
    name: 'Content Platform (MongoDB)',
    dialect: DatabaseType.MONGODB,
    items: [
      {
        name: 'posts',
        fields: [
          { name: '_id', type: 'ObjectId', isPrimary: true },
          { name: 'title', type: 'String' },
          { name: 'content', type: 'String' },
          { name: 'author', type: 'Object { id, name }' },
          { name: 'tags', type: 'Array<String>' }
        ]
      },
      {
        name: 'comments',
        fields: [
          { name: '_id', type: 'ObjectId', isPrimary: true },
          { name: 'post_id', type: 'ObjectId' },
          { name: 'text', type: 'String' },
          { name: 'timestamp', type: 'Date' }
        ]
      }
    ]
  }
];
