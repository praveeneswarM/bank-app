// test-full.js
import { query, initializeDatabase } from './src/config/database.js';
import logger from './src/config/logger.js';

async function testFullSetup() {
  console.log('🔧 Testing Full Database Setup...\n');
  
  try {
    // 1. Initialize tables
    console.log('1. Initializing database tables...');
    await initializeDatabase();
    console.log('   ✅ Tables created/verified\n');
    
    // 2. Check tables exist
    console.log('2. Verifying tables...');
    const tables = await query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    
    tables.rows.forEach(table => {
      console.log(`   ✅ Found table: ${table.table_name}`);
    });
    console.log('');
    
    // 3. Check if loans table is empty
    const loanCount = await query('SELECT COUNT(*) FROM loans');
    console.log(`3. Current loans: ${loanCount.rows[0].count} records\n`);
    
    if (loanCount.rows[0].count === '0') {
      console.log('4. Creating test data...');
      
      // Create test loan
      const loan = await query(`
        INSERT INTO loans (user_id, account_id, type, principal, interest_rate, tenure_months, emi_amount)
        VALUES (
          '123e4567-e89b-12d3-a456-426614174000',
          '223e4567-e89b-12d3-a456-426614174111',
          'personal',
          100000.00,
          10.5,
          12,
          8791.59
        )
        RETURNING id
      `);
      
      const loanId = loan.rows[0].id;
      console.log(`   ✅ Created test loan with ID: ${loanId}`);
      
      // Create schedule
      await query(`
        INSERT INTO loan_schedule (loan_id, installment_no, due_date, emi_amount, principal, interest, balance)
        VALUES 
          ($1, 1, NOW() + INTERVAL '1 month', 8791.59, 7915.09, 876.50, 92084.91),
          ($1, 2, NOW() + INTERVAL '2 months', 8791.59, 7980.23, 811.36, 84104.68),
          ($1, 3, NOW() + INTERVAL '3 months', 8791.59, 8045.89, 745.70, 76058.79)
      `, [loanId]);
      
      console.log('   ✅ Created 3 EMI schedule entries\n');
    }
    
    // 5. Final verification
    console.log('5. Final database status:');
    
    const finalLoanCount = await query('SELECT COUNT(*) FROM loans');
    const finalScheduleCount = await query('SELECT COUNT(*) FROM loan_schedule');
    const dbInfo = await query('SELECT current_database() as db, NOW() as time');
    
    console.log(`   📊 Database: ${dbInfo.rows[0].db}`);
    console.log(`   📊 Server Time: ${dbInfo.rows[0].time}`);
    console.log(`   📊 Total Loans: ${finalLoanCount.rows[0].count}`);
    console.log(`   📊 Total EMIs: ${finalScheduleCount.rows[0].count}`);
    
    console.log('\n✅ Database setup complete and verified!');
    console.log('\n📝 Next steps:');
    console.log('   1. Start your server: npm run dev');
    console.log('   2. Check database status: http://localhost:3006/health/db-check');
    console.log('   3. Test API endpoints with the loan routes');
    
  } catch (error) {
    console.error('\n❌ Setup failed:', error.message);
    console.error(error.stack);
  } finally {
    process.exit();
  }
}

testFullSetup();