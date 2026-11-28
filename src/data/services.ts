import { ServiceItem } from "@/types/barberpulse";

export const SOLAHONE_SERVICES: ServiceItem[] = [
  {
    id: "srv-potong",
    name: "Potong Rambut",
    price: 55000,
    durationMinutes: 40,
    description: "Konsultasi gaya, potong presisi, cuci rambut & styling pomade",
  },
  {
    id: "srv-jenggot",
    name: "Cukur Jenggot",
    price: 30000,
    durationMinutes: 20,
    description: "Hot towel shave, rapikan kumis & garis jenggot dengan razor",
  },
  {
    id: "srv-tonic",
    name: "Hair Tonic",
    price: 25000,
    durationMinutes: 10,
    description: "Pijat kulit kepala relaksasi dengan ginseng cooling hair tonic",
  },
  {
    id: "srv-komplit",
    name: "Paket Komplit",
    price: 95000,
    durationMinutes: 60,
    description: "Potong rambut + cukur jenggot hot towel + cuci & hair tonic",
  },
];
