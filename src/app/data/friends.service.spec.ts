import { TestBed } from '@angular/core/testing';
import { dbError, stubDb } from '../../testing/stub-db';
import { FriendsService } from './friends.service';

describe('FriendsService', () => {
  const service = () => TestBed.inject(FriendsService);

  it('does not search for fewer than 2 characters', async () => {
    const sent = stubDb([]);
    expect(await service().search(' a ')).toEqual([]);
    expect(sent).toEqual([]);
  });

  it('searches through the database function', async () => {
    const sent = stubDb([{ id: 'u2', username: 'Sam' }]);
    expect(await service().search('sa')).toEqual([{ id: 'u2', username: 'Sam' }]);
    expect(sent[0]).toMatchObject({ target: 'rpc/search_users', body: { p_query: 'sa' } });
  });

  it('lists friends by username and skips profiles it may not read', async () => {
    const sent = stubDb([
      { friend: { id: 'u3', username: 'Zed' } },
      { friend: null },
      { friend: { id: 'u2', username: 'Amy' } },
    ]);
    expect((await service().list('u1')).map((f) => f.username)).toEqual(['Amy', 'Zed']);
    expect(sent[0]).toMatchObject({ target: 'friends', params: { user_id: 'eq.u1' } });
  });

  it('adds a friend and tells the lists to reload', async () => {
    const sent = stubDb(null, 201);
    await service().add('u1', 'u2');
    expect(sent[0]).toMatchObject({
      method: 'POST',
      target: 'friends',
      body: { user_id: 'u1', friend_id: 'u2' },
    });
    expect(service().changes()).toBe(1);
  });

  it('counts adding someone twice as done', async () => {
    stubDb(dbError('duplicate key', '23505'), 409);
    await service().add('u1', 'u2');
    expect(service().changes()).toBe(1);
  });

  it('removes only the one friend', async () => {
    const sent = stubDb(null, 204);
    await service().remove('u1', 'u2');
    expect(sent[0]).toMatchObject({
      method: 'DELETE',
      target: 'friends',
      params: { user_id: 'eq.u1', friend_id: 'eq.u2' },
    });
    expect(service().changes()).toBe(1);
  });

  it('passes on errors without telling the lists to reload', async () => {
    stubDb(dbError('down'), 400);
    await expect(service().search('sam')).rejects.toThrow('Could not search for players: down');
    await expect(service().list('u1')).rejects.toThrow('Could not load your friends');
    await expect(service().add('u1', 'u2')).rejects.toThrow('Could not add the friend');
    await expect(service().remove('u1', 'u2')).rejects.toThrow('Could not remove the friend');
    expect(service().changes()).toBe(0);
  });
});
