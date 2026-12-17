import { LegalParagraph as P, LegalSection as Section } from './legal-section';

const CONTACT_EMAIL = process.env.EXPO_PUBLIC_CONTACT_EMAIL;

export const TERMS_UPDATED_AT = '17 de diciembre de 2026';

/**
 * Normas de uso. Apple exige que quien publica contenido (chat, perfil) las acepte, con
 * tolerancia cero hacia el contenido ofensivo y forma de denunciar y bloquear.
 */
export function TermsContent() {
  return (
    <>
      <Section title="Respeto, siempre">
        <P>
          PadelProTour es para organizar y jugar al pádel. En el chat, en tu perfil y en tu foto no
          se permiten insultos, acoso, amenazas, discriminación, contenido sexual o violento,
          spam ni nada ilegal. Tenemos tolerancia cero con este contenido.
        </P>
      </Section>

      <Section title="Juego limpio">
        <P>
          Anota solo resultados reales, no te hagas pasar por otra persona y no crees cuentas
          falsas. Los organizadores son responsables de las competiciones que crean.
        </P>
      </Section>

      <Section title="Denunciar y bloquear">
        <P>
          Si un mensaje o un perfil no cumple estas normas, denúncialo: en el chat del partido,
          con el icono de la bandera junto al mensaje; en un perfil, con “Denunciar”. Si no
          quieres ver los mensajes de alguien, bloquéalo desde el chat o desde su perfil. Puedes
          desbloquearlo cuando quieras desde su perfil.
        </P>
      </Section>

      <Section title="Qué hacemos con las denuncias">
        <P>
          Revisamos cada denuncia en menos de 24 horas. Si el contenido incumple las normas, lo
          retiramos y podemos suspender o eliminar la cuenta de quien lo publicó.
        </P>
      </Section>

      <Section title="Edad mínima">
        <P>Necesitas tener al menos 14 años para usar PadelProTour.</P>
      </Section>

      <Section title="Cambios y contacto">
        <P>
          Si cambiamos estas normas, te avisaremos en la app.{' '}
          {CONTACT_EMAIL
            ? `Para cualquier duda, escribe a ${CONTACT_EMAIL}.`
            : 'Para cualquier duda, escríbenos desde la web padelprotour.net.'}
        </P>
      </Section>
    </>
  );
}
