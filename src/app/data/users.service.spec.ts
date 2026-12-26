import { TestBed } from '@angular/core/testing';
import { dbError, stubDb } from '../../testing/stub-db';
import { UsersService } from './users.service';

const ID = '11111111-1111-4111-8111-111111111111';

describe('UsersService', () => {
  const service = () => TestBed.inject(UsersService);

  it('lists profiles by username', async () => {
    const sent = stubDb([{ id: ID, username: 'Sam' }]);
    expect(await service().list()).toEqual([{ id: ID, username: 'Sam' }]);
    expect(sent[0]).toMatchObject({ target: 'profiles', params: { order: 'username.asc' } });
  });

  it('gets one profile, or null when there is none', async () => {
    const sent = stubDb([]);
    expect(await service().get(ID)).toBeNull();
    expect(sent[0].params['id']).toBe(`eq.${ID}`);
  });

  it('does not ask the database about an id that is not valid', async () => {
    const sent = stubDb([]);
    expect(await service().get('abc')).toBeNull();
    expect(sent).toEqual([]);
  });

  it('passes on errors', async () => {
    stubDb(dbError('down'), 400);
    await expect(service().list()).rejects.toThrow('Could not load users: down');
    await expect(service().get(ID)).rejects.toThrow('Could not load the user: down');
  });
});
