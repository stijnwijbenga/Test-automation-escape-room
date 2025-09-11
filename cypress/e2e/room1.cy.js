describe('Room 1 UI', () => {
  it('finds hidden token and navigates to room 2', () => {
    cy.visit('/room1.html');
    cy.get('[data-testid="door-code-1"]').should('have.text', '\n        RED-2815\n      ');
    cy.get('#token').type('RED-2815');
    cy.contains('button', 'Validate').click();
    cy.location('pathname').should('include', '/room2.html');
  });
});


