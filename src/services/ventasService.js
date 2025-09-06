import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

export const guardarVenta = async (venta) => {
  await addDoc(collection(db, 'ventas'), {
    ...venta,
    fecha: serverTimestamp(),
  });
};