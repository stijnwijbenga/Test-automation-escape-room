describe('Room 1 UI', () => {
  it('assembles token from DOM + CSS + API and navigates to room 2', () => {
    cy.visit('/room1.html');

    // Step 1: base token from DOM
    cy.get('[data-testid="door-code-1"]').invoke('text').then((txt) => {
      const base = txt.trim(); // expected RED-28
      expect(base).to.eq('RED-28');

      // Step 2: suffix from button ::after pseudo-element
      cy.contains('button', 'Validate').then(($btn) => {
        const btn = $btn.get(0);
        const win = btn.ownerDocument.defaultView;
        const content = win.getComputedStyle(btn, '::after').getPropertyValue('content');
        const suffix = content.replaceAll('"', ''); // "15"
        expect(suffix).to.eq('15');

        // Step 3: fragment from API
        cy.request('/api/room1/fragment?i=3').then((resp) => {
          expect(resp.status).to.eq(200);
          expect(resp.body).to.have.property('fragment', '15');

          const token = `${base}${suffix}`; // RED-2815
          cy.get('#token').clear().type(token);
          cy.contains('button', 'Validate').click();
          cy.location('pathname').should('include', '/room2.html');
        });
      });
    });
  });
});


