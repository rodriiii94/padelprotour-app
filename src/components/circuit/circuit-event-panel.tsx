import { MaterialIcons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Category, PublicUserSummary, Registration } from '@/api/types';
import { PlayerSearch } from '@/components/circuit/player-search';
import { ActionChip } from '@/components/ui/action-chip';
import { GlassPanel } from '@/components/ui/glass-panel';
import { PlayerNames } from '@/components/ui/player-names';
import { SectionLabel } from '@/components/ui/section-label';
import { useColors } from '@/hooks/use-theme';
import { CIRCUIT_MIN_PAIRS, MAX_BRACKET_PAIRS, TIER_LABEL, formatDeadline } from '@/lib/circuit';
import { confirmAction } from '@/lib/confirm';
import { FontFamilies, Radii, Spacing, Typography, type ColorPalette } from '@/theme/tokens';

type Player = { id: number; name: string };

function entryPlayers(registration: Registration): Player[] {
  const pair = registration.pair;
  if (!pair) return [];
  return [
    { id: pair.player1_id, name: pair.player1?.name ?? `Jugador #${pair.player1_id}` },
    { id: pair.player2_id, name: pair.player2?.name ?? `Jugador #${pair.player2_id}` },
  ];
}

function includesPlayer(registration: Registration, userId: number | undefined): boolean {
  return userId !== undefined && entryPlayers(registration).some((player) => player.id === userId);
}

/**
 * Inscripción y sorteo de un torneo de circuito: cada jugador se apunta con un compañero (que
 * acepta la invitación) hasta la fecha límite; después el organizador sortea el cuadro.
 */
export function CircuitEventPanel({
  category,
  registrations,
  userId,
  isOrganizer,
  hasDraw,
  isMutating,
  onEnter,
  onAccept,
  onWithdraw,
  onDraw,
  onSetFinalQualifiers,
}: {
  category: Category;
  registrations: Registration[];
  userId: number | undefined;
  isOrganizer: boolean;
  hasDraw: boolean;
  isMutating: boolean;
  onEnter: (partnerId: number, playerId?: number) => void;
  onAccept: (registrationId: number) => void;
  onWithdraw: (registrationId: number) => void;
  onDraw: () => void;
  onSetFinalQualifiers: (places: number) => void;
}) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const entries = registrations.filter((r) => r.status !== 'rejected');
  const confirmed = entries.filter((r) => r.status === 'confirmed');
  const pending = entries.filter((r) => r.status === 'pending');
  const myEntry = entries.find((r) => includesPlayer(r, userId));
  const closesAt = category.registration_closes_at;
  const isDeadlinePast = closesAt ? new Date(closesAt) <= new Date() : false;
  const isOpen = !hasDraw && !isDeadlinePast;
  const enteredIds = entries.flatMap((r) => entryPlayers(r).map((player) => player.id));
  const isFinal = category.circuit_tier === 'final';
  const qualifiers = category.final_qualifiers ?? 16;

  const withdraw = (registration: Registration, title: string, message: string, confirmLabel: string) =>
    confirmAction({ title, message, confirmLabel, onConfirm: () => onWithdraw(registration.id) });

  const draw = () =>
    confirmAction({
      title: 'Sortear cuadro',
      message: `Cuadro de eliminación con las ${confirmed.length} parejas confirmadas, sorteado al azar. Las invitaciones sin aceptar se quedan fuera. Podrás deshacerlo mientras no haya ningún resultado.`,
      confirmLabel: 'Sortear',
      onConfirm: onDraw,
    });

  return (
    <>
      <View style={styles.pills}>
        <View style={styles.pill}>
          <MaterialIcons name="military-tech" size={14} color={colors.secondary} />
          <Text style={styles.pillLabel}>
            {TIER_LABEL[category.circuit_tier ?? 'regular']}
            {category.circuit_tier === 'regular' ? '' : ' · puntos dobles'}
          </Text>
        </View>
        {closesAt && (
          <View style={styles.pill}>
            <MaterialIcons name="event" size={14} color={colors.onSurfaceVariant} />
            <Text style={styles.pillLabel}>
              {isDeadlinePast ? 'Inscripción cerrada' : `Inscripción hasta el ${formatDeadline(closesAt)}`}
            </Text>
          </View>
        )}
      </View>

      {myEntry ? (
        <MyEntryCard
          entry={myEntry}
          userId={userId}
          canWithdraw={!hasDraw}
          isMutating={isMutating}
          onAccept={() => onAccept(myEntry.id)}
          onWithdraw={(title, message, label) => withdraw(myEntry, title, message, label)}
        />
      ) : isOpen ? (
        <GlassPanel style={styles.card}>
          <SectionLabel icon="person-add-alt" label="Inscríbete" />
          <Text style={styles.body}>
            Busca a tu compañero para este torneo. Le llegará la invitación y quedaréis inscritos cuando la acepte.
            {isFinal ? ` Solo pueden jugarla los ${qualifiers} primeros de la clasificación general.` : ''}
          </Text>
          <PlayerSearch
            actionLabel="Inscribirme con…"
            disabled={isMutating}
            excludeIds={userId ? [userId, ...enteredIds] : enteredIds}
            onPick={(partner) => onEnter(partner.id)}
          />
        </GlassPanel>
      ) : (
        <GlassPanel style={styles.card}>
          <Text style={styles.body}>
            {hasDraw ? 'El cuadro ya está sorteado.' : 'La inscripción de este torneo está cerrada.'}
          </Text>
        </GlassPanel>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Inscritos ({confirmed.length} {confirmed.length === 1 ? 'pareja' : 'parejas'})
        </Text>
        <GlassPanel style={styles.card}>
          {entries.length === 0 && <Text style={styles.body}>Todavía no se ha inscrito nadie.</Text>}
          {[...confirmed, ...pending].map((entry) => (
            <View key={entry.id} style={styles.entryRow}>
              <View style={styles.entryText}>
                <PlayerNames style={styles.entryName} players={entryPlayers(entry)} separator=" / " />
                {entry.status === 'pending' && <Text style={styles.meta}>Pendiente de aceptar</Text>}
              </View>
              {isOrganizer && !hasDraw && (
                <ActionChip
                  icon="close"
                  label="Quitar"
                  tone="danger"
                  fill={false}
                  disabled={isMutating}
                  onPress={() =>
                    withdraw(
                      entry,
                      'Quitar pareja',
                      `${entryPlayers(entry).map((p) => p.name).join(' / ')} dejará de estar inscrita en este torneo.`,
                      'Quitar'
                    )
                  }
                />
              )}
            </View>
          ))}
        </GlassPanel>
      </View>

      {isOrganizer && !hasDraw && isFinal && (
        <GlassPanel style={styles.card}>
          <Text style={styles.cardTitle}>Plazas de la Master Final</Text>
          <Text style={styles.body}>
            Pueden inscribirse los {qualifiers} primeros de la clasificación general. Si alguno renuncia, añade una plaza
            para que entre el siguiente.
          </Text>
          <View style={styles.actions}>
            <ActionChip
              icon="remove"
              label="Una menos"
              fill={false}
              disabled={isMutating || qualifiers <= 2}
              onPress={() => onSetFinalQualifiers(qualifiers - 1)}
            />
            <ActionChip
              icon="add"
              label="Una más"
              tone="accent"
              disabled={isMutating}
              onPress={() => onSetFinalQualifiers(qualifiers + 1)}
            />
          </View>
        </GlassPanel>
      )}

      {isOrganizer && !hasDraw && (
        <>
          <AddPairCard enteredIds={enteredIds} isMutating={isMutating} onAdd={(a, b) => onEnter(b, a)} />
          <GlassPanel style={styles.card}>
            <Text style={styles.cardTitle}>Cuadro del torneo</Text>
            <Text style={styles.body}>
              {isDeadlinePast
                ? 'La inscripción ya ha cerrado: sortea el cuadro.'
                : 'Puedes sortearlo cuando acabe la inscripción (o antes, si ya están todas las parejas).'}{' '}
              Eliminación directa sorteada al azar; si no cuadra el número de parejas, algunas pasan la primera ronda
              exentas.
            </Text>
            {(confirmed.length < CIRCUIT_MIN_PAIRS || confirmed.length > MAX_BRACKET_PAIRS) && (
              <Text style={styles.body}>
                {confirmed.length < CIRCUIT_MIN_PAIRS
                  ? `Hacen falta al menos ${CIRCUIT_MIN_PAIRS} parejas confirmadas (hay ${confirmed.length}).`
                  : `El máximo son ${MAX_BRACKET_PAIRS} parejas (hay ${confirmed.length}).`}
              </Text>
            )}
            <ActionChip
              icon="shuffle"
              label={isMutating ? 'Sorteando…' : 'Sortear cuadro'}
              tone="accent"
              disabled={isMutating || confirmed.length < CIRCUIT_MIN_PAIRS || confirmed.length > MAX_BRACKET_PAIRS}
              onPress={draw}
            />
          </GlassPanel>
        </>
      )}
    </>
  );
}

function MyEntryCard({
  entry,
  userId,
  canWithdraw,
  isMutating,
  onAccept,
  onWithdraw,
}: {
  entry: Registration;
  userId: number | undefined;
  canWithdraw: boolean;
  isMutating: boolean;
  onAccept: () => void;
  onWithdraw: (title: string, message: string, confirmLabel: string) => void;
}) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const partner = entryPlayers(entry).find((player) => player.id !== userId);
  const isInvited = entry.status === 'pending' && entry.registered_by !== userId;
  const isWaiting = entry.status === 'pending' && !isInvited;

  return (
    <GlassPanel style={styles.card}>
      <SectionLabel icon="how-to-reg" label="Tu inscripción" />
      <Text style={styles.body}>
        {isInvited
          ? `${partner?.name ?? 'Un jugador'} te ha invitado a jugar este torneo como pareja.`
          : isWaiting
            ? `Esperando a que ${partner?.name ?? 'tu compañero'} acepte la invitación.`
            : `Inscrito con ${partner?.name ?? 'tu compañero'}.`}
      </Text>
      <View style={styles.actions}>
        {isInvited && (
          <>
            <ActionChip
              label="Rechazar"
              tone="danger"
              fill={false}
              disabled={isMutating}
              onPress={() => onWithdraw('Rechazar invitación', 'No jugaréis este torneo juntos.', 'Rechazar')}
            />
            <ActionChip icon="check" label="Aceptar" tone="accent" disabled={isMutating} onPress={onAccept} />
          </>
        )}
        {isWaiting && (
          <ActionChip
            label="Cancelar invitación"
            tone="danger"
            fill={false}
            disabled={isMutating}
            onPress={() => onWithdraw('Cancelar invitación', 'Se borrará la inscripción.', 'Cancelar invitación')}
          />
        )}
        {entry.status === 'confirmed' && canWithdraw && (
          <ActionChip
            label="Borrarme"
            tone="danger"
            fill={false}
            disabled={isMutating}
            onPress={() =>
              onWithdraw(
                'Borrarte del torneo',
                `Tu pareja con ${partner?.name ?? 'tu compañero'} dejará de estar inscrita.`,
                'Borrarme'
              )
            }
          />
        )}
      </View>
    </GlassPanel>
  );
}

/** El organizador inscribe a dos jugadores cualesquiera (quedan confirmados). */
function AddPairCard({
  enteredIds,
  isMutating,
  onAdd,
}: {
  enteredIds: number[];
  isMutating: boolean;
  onAdd: (playerId: number, partnerId: number) => void;
}) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [isOpen, setIsOpen] = useState(false);
  const [first, setFirst] = useState<PublicUserSummary | null>(null);

  if (!isOpen) {
    return <ActionChip icon="group-add" label="Añadir pareja" onPress={() => setIsOpen(true)} />;
  }

  return (
    <GlassPanel style={styles.card}>
      <Text style={styles.cardTitle}>Añadir pareja</Text>
      <Text style={styles.body}>
        {first ? `Ahora, el compañero de ${first.name}.` : 'Elige al primer jugador.'} Queda inscrita sin que tengan que
        aceptar.
      </Text>
      <PlayerSearch
        key={first ? 'second' : 'first'}
        actionLabel={first ? 'Inscribir pareja' : 'Elegir'}
        disabled={isMutating}
        excludeIds={first ? [first.id, ...enteredIds] : enteredIds}
        onPick={(player) => {
          if (!first) {
            setFirst(player);
            return;
          }
          onAdd(first.id, player.id);
          setFirst(null);
          setIsOpen(false);
        }}
      />
      <ActionChip
        label="Cancelar"
        fill={false}
        onPress={() => {
          setFirst(null);
          setIsOpen(false);
        }}
      />
    </GlassPanel>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    pills: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.xs,
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 6,
      paddingHorizontal: Spacing.xs + 4,
      borderRadius: Radii.full,
      borderWidth: 1,
      borderColor: colors.glassBorder,
      backgroundColor: colors.glassFill,
    },
    pillLabel: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
    },
    card: {
      padding: Spacing.sm,
      gap: Spacing.xs,
    },
    cardTitle: {
      ...Typography.headlineSm,
      color: colors.primary,
    },
    section: {
      gap: Spacing.sm,
    },
    sectionTitle: {
      ...Typography.headlineSm,
      color: colors.primary,
    },
    body: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
    },
    meta: {
      ...Typography.bodySm,
      fontSize: 12,
      color: colors.secondaryContainer,
    },
    entryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      paddingVertical: 4,
    },
    entryText: {
      flex: 1,
    },
    entryName: {
      fontFamily: FontFamilies.bodyBold,
      fontSize: 15,
      lineHeight: 21,
      color: colors.primary,
    },
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'flex-end',
      gap: Spacing.xs,
    },
  });
