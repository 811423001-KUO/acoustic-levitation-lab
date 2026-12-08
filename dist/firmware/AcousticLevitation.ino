// Output pattern adapted from NDHU Physics, 2-9 Acoustic Levitation.
// Arduino Uno R3, ATmega328P, 16 MHz; the lab's external driver takes A0-A5.
// A0/A2/A4 alternate in opposite phase to A1/A3/A5.
#include <Arduino.h>

#if !defined(__AVR_ATmega328P__) || F_CPU != 16000000UL
#error Select an ATmega328P board with a 16 MHz clock.
#endif

const uint8_t outputMask = 0x3F;
const uint8_t firstPhase = 0x2A;

void setup() {
  cli();
  TCCR1B = 0;
  TCCR1A = 0;
  TCNT1 = 0;
  PORTC = (PORTC & ~outputMask) | firstPhase;
  DDRC |= outputMask;
  // Match the course setting: 16 MHz / (2 * (200 + 1)) = 39.801 kHz.
  OCR1A = 200;
  TIFR1 = _BV(OCF1A);
  TIMSK1 = _BV(OCIE1A);
  TCCR1B = _BV(WGM12) | _BV(CS10);
  sei();
}

ISR(TIMER1_COMPA_vect) {
  // On the ATmega328P a one written to PINC toggles the corresponding output.
  PINC = outputMask;
}

void loop() {}
