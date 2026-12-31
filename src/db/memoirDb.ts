import Dexie, { type Table } from 'dexie';

export interface Folder {
  id?: number;
  name: string;
  parentId: number | null;
  createdAt: number;
}

export interface Tag {
  id?: number;
  name: string;
}

export type NoteType = 'note' | 'link';

export interface Note {
  id?: number;
  type: NoteType;          
  title: string;
  content: string;         
  url?: string;            
  domain?: string;         
  folderId: number | null;
  tags: string[];
  isFavorite: boolean;
  isPinned: boolean;
  isInbox?: boolean;       
  createdAt: number;
  updatedAt: number;
}

class MemoirDatabase extends Dexie {
  notes!: Table<Note, number>;
  folders!: Table<Folder, number>;
  tags!: Table<Tag, number>;

  constructor() {
    super('MemoirDB');

    this.version(1).stores({
      notes: '++id, title, folderId, isFavorite, isPinned, updatedAt, *tags',
      folders: '++id, &name',
      tags: '++id, &name',
    });

    this.version(2)
      .stores({
        notes: '++id, type, title, url, domain, folderId, isFavorite, isPinned, isInbox, updatedAt, *tags',
        folders: '++id, &name',
        tags: '++id, &name',
      })
      .upgrade((tx) =>
        tx.table('notes').toCollection().modify((note) => {
          note.type = note.type ?? 'note';
          note.isInbox = note.isInbox ?? false;
        })
      );

    this.version(3)
      .stores({
        notes: '++id, type, title, url, domain, folderId, isFavorite, isPinned, isInbox, updatedAt, *tags',
        folders: '++id, name, parentId',
        tags: '++id, &name',
      })
      .upgrade((tx) =>
        tx.table('folders').toCollection().modify((folder) => {
          folder.parentId = folder.parentId ?? null;
        })
      );
  }
}

export const db = new MemoirDatabase();