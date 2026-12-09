// S09 — Privacybeleid. Own text, written for this clone specifically — not
// borrowed from the original app, and accurate to what this codebase
// actually does (no account, no server, no analytics SDK).
import { ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { AppBar } from "../../src/components/AppBar";

function Heading({ children }: { children: string }) {
  return <Text className="text-text text-base font-semibold mt-5 mb-1">{children}</Text>;
}

function Body({ children }: { children: string }) {
  return <Text className="text-muted text-sm leading-5">{children}</Text>;
}

export default function PrivacyScreen() {
  const router = useRouter();
  return (
    <View className="flex-1 bg-bg">
      <AppBar title="Privacybeleid" onBack={() => router.back()} />
      <ScrollView className="flex-1 px-4 pt-2" contentContainerStyle={{ paddingBottom: 32 }}>
        <Body>
          Deze hardloop-app is gemaakt voor gebruik binnen GGZ Hezenberg. Dit beleid legt in
          gewone taal uit wat er met je gegevens gebeurt.
        </Body>

        <Heading>Wat we bijhouden</Heading>
        <Body>
          Je trainingsgeschiedenis, GPS-route, tempo per interval en je eigen workouts en
          instellingen. Dat is alles — er is geen naam, e-mailadres of ander identificerend
          gegeven nodig om de app te gebruiken, dus dat vragen we ook niet.
        </Body>

        <Heading>Waar het staat</Heading>
        <Body>
          Volledig op je eigen telefoon, in een versleutelde database. Er is geen account en geen
          server waar deze gegevens naartoe gestuurd worden. Een internetverbinding is alleen
          nodig om de kaartachtergrond (straten, gebouwen) te laden — de route zelf en al je
          andere gegevens gaan nooit over het netwerk.
        </Body>

        <Heading>Met wie we het delen</Heading>
        <Body>
          Met niemand, automatisch. Jij bepaalt zelf of en wanneer je een training deelt, via de
          "Delen als GPX-bestand"-knop — dat stuur je dan zelf, via een app van jouw keuze.
        </Body>

        <Heading>Back-ups</Heading>
        <Body>
          Een back-up die je zelf maakt (Instellingen → Back-up) is versleuteld met een
          wachtwoord dat jij kiest. Bewaar dat wachtwoord goed: zonder dat wachtwoord kan het
          back-upbestand door niemand — ook niet door ons — worden geopend.
        </Body>

        <Heading>Verwijderen</Heading>
        <Body>
          Via Instellingen → "Verwijder mijn gegevens" wis je al je trainingen, routes en eigen
          workouts van dit toestel. Omdat er geen server is, is er ook nergens anders iets om te
          verwijderen.
        </Body>

        <Heading>Vragen</Heading>
        <Body>
          Voor vragen over dit beleid of over deze app binnen GGZ Hezenberg kun je terecht bij je
          begeleider of contactpersoon.
        </Body>
      </ScrollView>
    </View>
  );
}
