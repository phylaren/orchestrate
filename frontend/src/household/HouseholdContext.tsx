import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { householdsApi } from '../api/endpoints';
import type { Household, Membership, MembershipPermission, Uuid } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { useAsync } from '../hooks/useAsync';

interface HouseholdData {
  household: Household;
  members: Membership[];
}

interface HouseholdContextValue {
  householdId: Uuid;
  household: Household;
  members: Membership[];
  me: Membership | undefined;
  isOwner: boolean;
  can: (permission: MembershipPermission) => boolean;
  memberName: (userId: Uuid | null | undefined) => string;
  reload: () => Promise<void>;
}

const HouseholdContext = createContext<HouseholdContextValue | null>(null);

export function useHouseholdData(householdId: Uuid) {
  return useAsync<HouseholdData>(async () => {
    const [household, members] = await Promise.all([
      householdsApi.get(householdId),
      householdsApi.members(householdId)
    ]);
    return { household, members };
  }, [householdId]);
}

export function HouseholdProvider({
  householdId,
  data,
  reload,
  children
}: {
  householdId: Uuid;
  data: HouseholdData;
  reload: () => Promise<void>;
  children: ReactNode;
}) {
  const { user } = useAuth();
  const me = data.members.find((member) => member.user.id === user?.id);
  const isOwner = data.household.owner?.id === user?.id;

  const can = useCallback(
    (permission: MembershipPermission) => isOwner || Boolean(me?.permissions.includes(permission)),
    [isOwner, me]
  );

  const memberName = useCallback(
    (userId: Uuid | null | undefined) => {
      if (!userId) return '—';
      return data.members.find((member) => member.user.id === userId)?.user.displayName ?? 'Колишній учасник';
    },
    [data.members]
  );

  const value = useMemo<HouseholdContextValue>(
    () => ({
      householdId,
      household: data.household,
      members: data.members,
      me,
      isOwner,
      can,
      memberName,
      reload
    }),
    [householdId, data, me, isOwner, can, memberName, reload]
  );

  return <HouseholdContext.Provider value={value}>{children}</HouseholdContext.Provider>;
}

export function useHousehold(): HouseholdContextValue {
  const context = useContext(HouseholdContext);
  if (!context) throw new Error('useHousehold must be used inside HouseholdProvider');
  return context;
}
